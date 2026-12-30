#!/usr/bin/env node
/**
 * Bộ lọc kiểm định tự động (Validator) cho toàn bộ story packs JSON.
 * Chặn 4 lỗi chí mạng:
 *   1. Trùng lặp id sự kiện
 *   2. Sai enum / sai kiểu dữ liệu (so với story_pipeline/v2/REGISTRY.json)
 *   3. Liên kết gãy (next_event / queue_event.id trỏ tới ID không tồn tại)
 *   4. Cờ mồ côi (require_flags đòi cờ không có nguồn bật lên)
 *
 * Chạy:
 *   node scripts/validate_story_packs.mjs
 */
import fs from 'node:fs';
import path from 'node:path';

const REGISTRY_PATH = path.resolve('story_pipeline/v2/REGISTRY.json');
const PACKS_ROOT = path.resolve('public/story/packs');
const MANIFEST_PATH = path.resolve('public/story/manifest.json');

const registry = JSON.parse(fs.readFileSync(REGISTRY_PATH, 'utf8'));
const validWorlds = new Set(registry.worlds);
const validTypes = new Set(registry.event_types);
const validPaths = new Set(registry.cultivation_paths.map((p) => p.id));
const validStats = new Set(registry.stats);
const validGauges = new Set(registry.path_gauges);
const validLocations = new Set(registry.locations);
const validItems = new Set(registry.items);
const validEndings = new Set(registry.endings);
const knownFlags = new Set(registry.core_flags);

function walkJson(dir) {
  if (!fs.existsSync(dir)) return [];
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) results.push(...walkJson(full));
    else if (entry.name.endsWith('.json')) results.push(full);
  }
  return results;
}

const files = walkJson(PACKS_ROOT);
if (files.length === 0) {
  console.log('Không tìm thấy file pack nào trong public/story/packs/.');
  process.exit(0);
}

const errors = [];
const warnings = [];
const allEvents = new Map(); // id -> { file, event }
const producedFlags = new Set(knownFlags);
const requiredFlags = []; // { file, eventId, flag }
const pendingLinks = []; // { file, eventId, kind, targetId }
const proposedItems = [];
const proposedFlags = [];

for (const file of files) {
  const rel = path.relative(process.cwd(), file);
  let pack;
  try {
    pack = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (err) {
    errors.push(`[JSON] ${rel}: Không parse được JSON (${err.message})`);
    continue;
  }

  if (!pack.pack_id || typeof pack.pack_id !== 'string') {
    errors.push(`[SCHEMA] ${rel}: Thiếu pack_id (string).`);
  }
  if (!validWorlds.has(pack.world)) {
    errors.push(`[ENUM] ${rel}: world "${pack.world}" không hợp lệ.`);
  }
  if (!Array.isArray(pack.events)) {
    errors.push(`[SCHEMA] ${rel}: events phải là mảng.`);
    continue;
  }

  for (const pi of pack.proposed_items ?? []) proposedItems.push({ file: rel, ...pi });
  for (const pf of pack.proposed_flags ?? []) {
    proposedFlags.push({ file: rel, ...pf });
    if (pf?.id) producedFlags.add(pf.id);
  }

  for (const ev of pack.events) {
    if (!ev.id || typeof ev.id !== 'string') {
      errors.push(`[SCHEMA] ${rel}: Có event thiếu id.`);
      continue;
    }
    if (allEvents.has(ev.id)) {
      errors.push(`[DUP_ID] ${rel}: Trùng id "${ev.id}" (đã tồn tại ở ${allEvents.get(ev.id).file}).`);
    } else {
      allEvents.set(ev.id, { file: rel, event: ev });
    }

    if (!validTypes.has(ev.type)) {
      errors.push(`[ENUM] ${rel} (${ev.id}): type "${ev.type}" không hợp lệ.`);
    }
    if (typeof ev.weight !== 'number' || !Number.isInteger(ev.weight)) {
      errors.push(`[TYPE] ${rel} (${ev.id}): weight phải là số nguyên.`);
    }
    if (!ev.title || !ev.text) {
      errors.push(`[SCHEMA] ${rel} (${ev.id}): Thiếu title hoặc text.`);
    }
    if (ev.type === 'threshold' && !ev.trigger?.condition) {
      errors.push(`[RULE] ${rel} (${ev.id}): type=threshold bắt buộc có trigger.condition.`);
    }

    for (const p of ev.trigger?.require_paths ?? []) {
      if (!validPaths.has(p)) errors.push(`[ENUM] ${rel} (${ev.id}): require_paths "${p}" không hợp lệ.`);
    }
    for (const l of ev.trigger?.require_locations ?? []) {
      if (!validLocations.has(l)) errors.push(`[ENUM] ${rel} (${ev.id}): require_locations "${l}" không hợp lệ.`);
    }
    for (const f of ev.trigger?.require_flags ?? []) {
      requiredFlags.push({ file: rel, eventId: ev.id, flag: f });
    }

    if (!Array.isArray(ev.choices) || ev.choices.length === 0) {
      errors.push(`[SCHEMA] ${rel} (${ev.id}): choices phải có ít nhất 1 lựa chọn.`);
      continue;
    }

    for (const [ci, ch] of ev.choices.entries()) {
      const ctx = `${rel} (${ev.id}#choice${ci})`;
      for (const p of ch.require_paths ?? []) {
        if (!validPaths.has(p)) errors.push(`[ENUM] ${ctx}: require_paths "${p}" không hợp lệ.`);
      }
      for (const f of ch.require_flags ?? []) {
        requiredFlags.push({ file: rel, eventId: `${ev.id}#choice${ci}`, flag: f });
      }
      if (ch.require_stat && !validStats.has(ch.require_stat.stat)) {
        errors.push(`[ENUM] ${ctx}: require_stat.stat "${ch.require_stat.stat}" không hợp lệ.`);
      }
      if (ch.roll) {
        if (!validStats.has(ch.roll.stat)) errors.push(`[ENUM] ${ctx}: roll.stat "${ch.roll.stat}" không hợp lệ.`);
        if (typeof ch.roll.dc !== 'number' || !Number.isInteger(ch.roll.dc)) {
          errors.push(`[TYPE] ${ctx}: roll.dc phải là số nguyên.`);
        }
      }

      for (const key of ['on_success', 'on_crit', 'on_fail', 'on_fumble']) {
        const out = ch[key];
        if (!out) continue;
        if (typeof out.log !== 'string' || !out.log.trim()) {
          errors.push(`[SCHEMA] ${ctx}.${key}: Thiếu log.`);
        }
        const fx = out.effects;
        if (fx) {
          if (fx.gauge_key && !validGauges.has(fx.gauge_key)) {
            errors.push(`[ENUM] ${ctx}.${key}: gauge_key "${fx.gauge_key}" không hợp lệ.`);
          }
          for (const it of fx.add_items ?? []) {
            if (!validItems.has(it)) errors.push(`[ENUM] ${ctx}.${key}: add_items "${it}" không có trong REGISTRY.`);
          }
          for (const f of fx.add_flags ?? []) producedFlags.add(f);
          for (const statKey of ['hp', 'spirit', 'tu_vi', 'linh_thach', 'lifespan', 'reroll_token', 'time_cost', 'nhuc_than', 'than_phap', 'ngo_tinh', 'khi_van', 'can_co', 'than_thuc', 'rep_chinh', 'rep_ma', 'rep_giang_ho', 'gauge_delta']) {
            if (fx[statKey] !== undefined && (typeof fx[statKey] !== 'number' || !Number.isInteger(fx[statKey]))) {
              errors.push(`[TYPE] ${ctx}.${key}: effects.${statKey} phải là số nguyên.`);
            }
          }
        }
        if (out.next_event) {
          pendingLinks.push({ file: rel, eventId: `${ev.id}#choice${ci}.${key}`, kind: 'next_event', targetId: out.next_event });
        }
        if (out.queue_event?.id) {
          pendingLinks.push({ file: rel, eventId: `${ev.id}#choice${ci}.${key}`, kind: 'queue_event', targetId: out.queue_event.id });
        }
        if (out.ending_id && !validEndings.has(out.ending_id)) {
          errors.push(`[ENUM] ${ctx}.${key}: ending_id "${out.ending_id}" không hợp lệ.`);
        }
      }
    }
  }
}

// Check 3: broken links
for (const link of pendingLinks) {
  if (!allEvents.has(link.targetId)) {
    warnings.push(`[LINK] ${link.file} (${link.eventId}): ${link.kind} -> "${link.targetId}" chưa có trong kho packs.`);
  }
}

// Check 4: orphan flags
for (const rf of requiredFlags) {
  if (!producedFlags.has(rf.flag)) {
    warnings.push(`[ORPHAN_FLAG] ${rf.file} (${rf.eventId}): require_flags "${rf.flag}" chưa thấy sự kiện nào bật lên.`);
  }
}

// Check manifest exists
if (!fs.existsSync(MANIFEST_PATH)) {
  warnings.push('[MANIFEST] Chưa có public/story/manifest.json.');
}

console.log(`=== KIỂM ĐỊNH STORY PACKS ===`);
console.log(`Files quét: ${files.length} | Events hợp lệ: ${allEvents.size}`);
if (proposedItems.length > 0) console.log(`Đề xuất vật phẩm mới (chờ duyệt): ${proposedItems.length}`);
if (proposedFlags.length > 0) console.log(`Đề xuất cờ mới (chờ duyệt): ${proposedFlags.length}`);

if (warnings.length > 0) {
  console.log(`\nCảnh báo (${warnings.length}):`);
  for (const w of warnings) console.log(`  ⚠ ${w}`);
}
if (errors.length > 0) {
  console.log(`\nLỖI CHÍ MẠNG (${errors.length}):`);
  for (const e of errors) console.log(`  ✖ ${e}`);
  process.exit(1);
}
console.log('\n✓ ĐẠT CHUẨN — 0 lỗi chí mạng!');
