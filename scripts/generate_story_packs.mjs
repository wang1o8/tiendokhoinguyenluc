#!/usr/bin/env node
/**
 * Tự động hóa toàn bộ quy trình sinh Story Packs qua Gemini API (Google AI Studio API Key).
 * - Đọc thẳng các file chunk trong story_pipeline/chunks/<path_id>/
 * - Tự gắn SYSTEM_INSTRUCTION.md + STYLE_GUIDE.md + LOGIC_RULES.md + AI_STUDIO_SCHEMA.json
 * - Tự bỏ qua file đã sinh xong (resume được khi mất mạng / chạm rate limit)
 * - Tự động cập nhật public/story/manifest.json
 *
 * Cách dùng:
 *   $env:GEMINI_API_KEY="AIza..."
 *   node scripts/generate_story_packs.mjs --path phap_tu --limit 2
 *   node scripts/generate_story_packs.mjs --path co_tu --model gemini-2.5-flash --delay 4000
 *   node scripts/generate_story_packs.mjs --all --limit 3
 */
import fs from 'node:fs';
import path from 'node:path';

const PATH_META = {
  phap_tu: { novel: 'Phàm Nhân Tu Tiên', gauge: 'linh_luc_loan', tone: 'Điềm tĩnh, cẩn trọng, ẩn nhẫn, coi trọng đan dược/trận pháp/bùa chú.' },
  the_tu: { novel: 'Bách Luyện Thành Thần', gauge: 'huyet_sat', tone: 'Mạnh mẽ, chịu đòn rèn gân cốt, huyết khí sôi trào.' },
  kiem_tu: { novel: 'Kiếm Lai', gauge: 'kiem_tam_ton', tone: 'Sâu lắng, sắc lạnh, trọng lễ nghĩa, quyền ý, kiếm ý và đạo tâm.' },
  ma_tu: { novel: 'Cầu Ma', gauge: 'sat_y', tone: 'Cô độc, bi tráng, hoang dã, sức mạnh Man tộc và chấp niệm.' },
  co_tu: { novel: 'Cổ Chân Nhân', gauge: 'co_hunger', tone: 'Lạnh lùng, thực lợi tuyệt đối, nuôi/hợp luyện cổ trùng.' },
  quy_tu: { novel: 'Tiên Nghịch', gauge: 'am_khi', tone: 'Lạnh lẽo, nghịch thiên, đậm mùi nhân quả và sinh tử.' },
  dan_phu_tu: { novel: 'Nhất Niệm Vĩnh Hằng', gauge: 'dan_doc', tone: 'Hóm hỉnh nhẹ cổ phong, quý mạng sợ chết, luyện đan nổ lò.' },
  ngu_thu_tu: { novel: 'Sủng Mị', gauge: 'thu_hon_loan', tone: 'Hoang dã, bản năng, khế ước Hồn Sủng và nguy cơ phản phệ.' },
};

function parseArgs(argv) {
  const opts = {
    pathId: 'phap_tu',
    all: false,
    limit: 0,
    model: 'gemini-2.5-flash',
    delay: 4000,
    eventsPerPack: 12,
  };
  for (let i = 2; i < argv.length; i++) {
    const k = argv[i];
    const v = argv[i + 1];
    if (k === '--path' && v) { opts.pathId = v; i++; }
    else if (k === '--all') opts.all = true;
    else if (k === '--limit' && v) { opts.limit = Number(v) || 0; i++; }
    else if (k === '--model' && v) { opts.model = v; i++; }
    else if (k === '--delay' && v) { opts.delay = Math.max(500, Number(v) || 4000); i++; }
    else if (k === '--events' && v) { opts.eventsPerPack = Math.max(3, Number(v) || 12); i++; }
  }
  return opts;
}

const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) {
  console.error('Thiếu GEMINI_API_KEY! Chạy trong PowerShell trước:\n  $env:GEMINI_API_KEY="AIza..."');
  process.exit(1);
}

const opts = parseArgs(process.argv);
const sysText = [
  fs.readFileSync('story_pipeline/SYSTEM_INSTRUCTION.md', 'utf8'),
  '\n\n---\n\n',
  fs.readFileSync('story_pipeline/STYLE_GUIDE.md', 'utf8'),
  '\n\n---\n\n',
  fs.readFileSync('story_pipeline/LOGIC_RULES.md', 'utf8'),
].join('');
const schema = JSON.parse(fs.readFileSync('story_pipeline/AI_STUDIO_SCHEMA.json', 'utf8'));

const manifestPath = path.resolve('public/story/manifest.json');
function registerInManifest(publicRelUrl) {
  const m = fs.existsSync(manifestPath)
    ? JSON.parse(fs.readFileSync(manifestPath, 'utf8'))
    : { version: '1.0.0', packs: [] };
  if (!m.packs.includes(publicRelUrl)) {
    m.packs.push(publicRelUrl);
    fs.writeFileSync(manifestPath, JSON.stringify(m, null, 2) + '\n', 'utf8');
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function callGemini(prompt, retries = 3) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${opts.model}:generateContent?key=${apiKey}`;
  const body = {
    systemInstruction: { parts: [{ text: sysText }] },
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig: {
      responseMimeType: 'application/json',
      responseSchema: schema,
      temperature: 0.7,
    },
  };
  for (let attempt = 1; attempt <= retries; attempt++) {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (res.ok) {
      const data = await res.json();
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text) throw new Error('API trả về rỗng');
      return JSON.parse(text);
    }
    const errText = await res.text();
    if (res.status === 429 || res.status >= 500) {
      const wait = opts.delay * attempt * 2;
      console.warn(`  ⏳ Lỗi tạm (${res.status}), đợi ${Math.round(wait / 1000)}s rồi thử lại (${attempt}/${retries})...`);
      await sleep(wait);
      continue;
    }
    throw new Error(`HTTP ${res.status}: ${errText.slice(0, 300)}`);
  }
  throw new Error('Quá số lần thử lại');
}

const targetPaths = opts.all ? Object.keys(PATH_META) : [opts.pathId];

for (const pid of targetPaths) {
  const meta = PATH_META[pid];
  if (!meta) {
    console.error(`path_id không hợp lệ: ${pid}`);
    continue;
  }
  const chunkDir = path.resolve('story_pipeline', 'chunks', pid);
  if (!fs.existsSync(chunkDir)) continue;
  const outDir = path.resolve('public', 'story', 'packs', 'paths', pid);
  fs.mkdirSync(outDir, { recursive: true });

  const files = fs.readdirSync(chunkDir).filter((f) => f.endsWith('.txt')).sort();
  let processed = 0;

  for (const file of files) {
    if (opts.limit > 0 && processed >= opts.limit) break;
    const chRange = file.replace(/\.txt$/, '');
    const packId = `pham_${pid}_${chRange}`;
    const outFile = path.join(outDir, `${packId}.json`);
    const pubUrl = `/story/packs/paths/${pid}/${packId}.json`;

    if (fs.existsSync(outFile)) {
      console.log(`⏭ Bỏ qua (đã có): ${packId}`);
      continue;
    }

    const content = fs.readFileSync(path.join(chunkDir, file), 'utf8');
    const prompt = [
      `Dựa vào nội dung chương truyện đính kèm (gốc: ${meta.novel}), hãy chắt lọc ${Math.max(4, opts.eventsPerPack - 2)} đến ${opts.eventsPerPack} sự kiện hay nhất, không lặp mô-típ, xuất đúng Structured Output JSON.`,
      ``,
      `Thông số gói:`,
      `- world: pham_gioi`,
      `- path_id: ${pid}`,
      `- gauge_key: ${meta.gauge}`,
      `- source_chapters: ${chRange}`,
      `- pack_id: ${packId}`,
      `- sắc thái riêng: ${meta.tone}`,
      ``,
      `Yêu cầu: trộn đủ one_off, chain (có flag & queue_event), milestone/hidden, và ít nhất 1 threshold dùng ${meta.gauge} >= 80. Lời văn mới kiểu thủy mặc (45–120 từ), đại từ "ngươi". Chỉ dùng enum hợp lệ; vật phẩm/cờ mới cho vào proposed_items / proposed_flags.`,
      ``,
      `=== NỘI DUNG CHƯƠNG NGUỒN ===`,
      content,
    ].join('\n');

    console.log(`🚀 Đang sinh ${packId} (${Math.round(content.length / 1024)} KB)...`);
    try {
      const json = await callGemini(prompt);
      fs.writeFileSync(outFile, JSON.stringify(json, null, 2) + '\n', 'utf8');
      registerInManifest(pubUrl);
      console.log(`  ✓ Đã lưu ${packId}.json (${json.events?.length ?? 0} sự kiện)`);
      processed++;
      await sleep(opts.delay);
    } catch (err) {
      console.error(`  ✖ Lỗi ${packId}: ${err.message}`);
    }
  }
}

console.log('\nHoàn tất! Chạy kiểm định: node scripts/validate_story_packs.mjs');
