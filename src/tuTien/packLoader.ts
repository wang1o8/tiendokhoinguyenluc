import {renderWords} from '../../src/words';
import words from '../../public/story/text/packLoader.json';
import {LOCATIONS} from './data'
function reachableCap(t?:ExternalPackEvent['trigger']){
 if(t?.max_realm==null)return
 const stages=t.require_locations?.map(id=>LOCATIONS.find(l=>l.id===id)?.minStage??1)
 return Math.max(t.max_realm,stages?.length?Math.min(...stages):1) as StoryEventDef['maxStage']
}
import { CULTIVATION_PATHS } from "./types";
import type { CultivationPathId, GaugeKey, StoryEventDef } from './types';

export interface ExternalPackOutcome {
  log: string;
  effects?: {
    hp?: number;
    spirit?: number;
    tu_vi?: number;
    linh_thach?: number;
    lifespan?: number;
    reroll_token?: number;
    nhuc_than?: number;
    than_phap?: number;
    ngo_tinh?: number;
    khi_van?: number;
    can_co?: number;
    than_thuc?: number;
    rep_chinh?: number;
    rep_ma?: number;
    rep_giang_ho?: number;
    gauge_key?: GaugeKey;
    gauge_delta?: number;
    add_flags?: string[];
    remove_flags?: string[];
    add_items?: string[];
  };
  queue_event?: {
    id: string;
    delay_turns: number;
  };
  next_event?: string;
  ending_id?: string;
}

export interface ExternalPackEvent {
  id: string;
  type: 'one_off' | 'chain' | 'threshold' | 'milestone' | 'hidden' | 'variant';
  title: string;
  weight: number;
  text: string;
  trigger?: {
    require_backgrounds?:string[];
    require_talents?:string[];
    unaligned?:boolean;
    content_tags?:import('./contentSettings').ContentTag[];
    queued_only?:boolean;
    require_paths?: CultivationPathId[];
    require_locations?: string[];
    require_flags?: string[];
    forbid_flags?: string[];
    min_realm?: number;
    max_realm?: number;
    exact_age?: number;
    min_age?: number;
    condition?: string;
    once?: boolean;
  };
  choices: Array<{
    label: string;
    require_paths?: CultivationPathId[];
    require_flags?: string[];
    require_stat?: { stat: string; min: number };
    roll?: { stat: string; dc: number };
    on_success: ExternalPackOutcome;
    on_crit?: ExternalPackOutcome;
    on_fail?: ExternalPackOutcome;
    on_fumble?: ExternalPackOutcome;
  }>;
}

export interface ExternalStoryPack {
  path_id?:CultivationPathId|'common';
  version?:number;
  pack_id: string;
  world: string;
  source_chapters: string;
  events: ExternalPackEvent[];
}

function mapOutcome(o: ExternalPackOutcome) {
  const fx = o.effects ?? {};
  const stats = {
    ...(fx.nhuc_than ? { nhuc_than: fx.nhuc_than } : {}),
    ...(fx.than_phap ? { than_phap: fx.than_phap } : {}),
    ...(fx.ngo_tinh ? { ngo_tinh: fx.ngo_tinh } : {}),
    ...(fx.khi_van ? { khi_van: fx.khi_van } : {}),
    ...(fx.can_co ? { can_co: fx.can_co } : {}),
    ...(fx.than_thuc ? { than_thuc: fx.than_thuc } : {}),
  };
  const rep = {
    ...(fx.rep_chinh ? { chinh: fx.rep_chinh } : {}),
    ...(fx.rep_ma ? { ma: fx.rep_ma } : {}),
    ...(fx.rep_giang_ho ? { giang_ho: fx.rep_giang_ho } : {}),
  };
  return {
    text: o.log,
    hp: fx.hp,
    spirit: fx.spirit,
    tuVi: fx.tu_vi,
    linhThach: fx.linh_thach,
    lifespan: fx.lifespan,
    rerollToken: fx.reroll_token,
    stats: Object.keys(stats).length > 0 ? stats : undefined,
    rep: Object.keys(rep).length > 0 ? rep : undefined,
    gaugeKey: fx.gauge_key,
    gaugeDelta: fx.gauge_delta,
    flags: fx.add_flags,
    removeFlags: fx.remove_flags,
    queueEvent: o.queue_event
      ? { id: o.queue_event.id, delayTurns: Math.max(1, o.queue_event.delay_turns || 1) }
      : undefined,
    items: fx.add_items,
    next: o.next_event,
    die: o.ending_id,
  };
}

/** Converts an external AI Studio JSON pack into runtime StoryEventDef[] entries. */
export function convertExternalPack(pack: ExternalStoryPack, sourcePath?: CultivationPathId): StoryEventDef[] {
  const path=pack.path_id==='common'?undefined:pack.path_id??sourcePath;
  return pack.events.map((ev,index) => ({
    contentTags:ev.trigger?.content_tags,
    packId:pack.pack_id,
    // Explicit localities supersede an anthology's default world.
    world:ev.trigger?.require_locations?.length?undefined:pack.world,
    locations:ev.trigger?.require_locations,
    backgrounds:ev.trigger?.require_backgrounds,
    talents:ev.trigger?.require_talents,
    exactAge:ev.trigger?.exact_age,
    unaligned:ev.trigger?.unaligned,
    queuedOnly:ev.trigger?.queued_only,
    initiation: !pack.version && index===0 && pack.source_chapters?.startsWith('ch0001_') ? sourcePath : undefined,
    id: ev.id,
    arc: ev.type === 'milestone' ? 'main' : 'explore',
    eventType: ev.type,
    title: ev.title,
    locationId: ev.trigger?.require_locations?.[0],
    minStage: (ev.trigger?.min_realm as StoryEventDef['minStage']) ?? undefined,
    maxStage: reachableCap(ev.trigger),
    minAge: ev.trigger?.exact_age ?? ev.trigger?.min_age,
    needFlags: ev.trigger?.require_flags,
    notFlags: ev.trigger?.forbid_flags,
    requirePaths: ev.trigger?.require_paths?.length ? ev.trigger.require_paths : path ? [path] : undefined,
    condition: ev.trigger?.condition,
    once: ev.trigger?.once ?? (ev.type === 'milestone' || ev.type === 'hidden'),
    weight: Math.max(0.2, (ev.weight || 5) / 10),
    text: ev.text,
    choices: ev.choices.map((ch) => {
      const req: NonNullable<StoryEventDef['choices'][number]['req']> = [];
      if (ch.require_paths?.length) {
        req.push({ requirePaths: ch.require_paths, label: renderWords(words.t001, ch.require_paths.join('/')) });
      }
      if (ch.require_flags?.length) {
        for (const f of ch.require_flags) req.push({ flag: f, label: renderWords(words.t002, f) });
      }
      if (ch.require_stat) {
        req.push({
          stat: ch.require_stat.stat as NonNullable<StoryEventDef['choices'][number]['check']>['stat'],
          min: ch.require_stat.min,
          label: `${ch.require_stat.stat} ≥ ${ch.require_stat.min}`,
        });
      }
      return {
        text: ch.label,
        subText: ch.roll ? `Gieo d20 ${ch.roll.stat} (DC ${ch.roll.dc})` : undefined,
        req: req.length > 0 ? req : undefined,
        check: ch.roll
          ? {
              stat: ch.roll.stat as NonNullable<StoryEventDef['choices'][number]['check']>['stat'],
              dc: ch.roll.dc,
            }
          : undefined,
        pass: mapOutcome(ch.on_success),
        crit: ch.on_crit ? mapOutcome(ch.on_crit) : undefined,
        fail: ch.on_fail ? mapOutcome(ch.on_fail) : undefined,
        fumble: ch.on_fumble ? mapOutcome(ch.on_fumble) : undefined,
      };
    }),
  }));
}

/** Fetches all packs listed in /story/manifest.json (non-fatal if absent). */
export async function loadExternalStoryPacks(): Promise<StoryEventDef[]> {
  try {
    const res = await fetch('/story/manifest.json');
    if (!res.ok) return [];
    const manifest = (await res.json()) as { packs?: string[] };
    const loaded: StoryEventDef[] = [];
    const urls = [...new Set(manifest.packs ?? [])];
    const responses = await Promise.all(
      urls.map(async (url) => {
        try {
          const pr = await fetch(url);
          if (!pr.ok) return null;
          return (await pr.json()) as ExternalStoryPack;
        } catch {
          return null;
        }
      }),
    );
    for (const [index, pack] of responses.entries()) {
      const source = CULTIVATION_PATHS.find(p => urls[index].includes("/paths/" + p.id + "/"));
      if (pack && Array.isArray(pack.events)) loaded.push(...convertExternalPack(pack, source?.id));
    }
    if(responses.some(x=>!Array.isArray(x?.events))||loaded.length!==new Set(loaded.map(x=>x.id)).size)
      console.warn('Có gói sự kiện thiếu hoặc trùng ID',urls.filter((_,i)=>!responses[i]?.events))
    return [...new Map(loaded.map(x=>[x.id,x])).values()];
  } catch {
    return [];
  }
}
