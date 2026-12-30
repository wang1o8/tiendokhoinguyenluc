import {
  BACKGROUNDS,
  BASE_STATS,
  ENDINGS,
  START_AGE,
  STAGE_LIFESPAN,
  TRAITS,
  YEAR_MS,
} from './content';
import { PHAM_EVENTS } from './phamEvents';
import {
  STAT_KEYS,
  type Choice,
  type Ending,
  type Outcome,
  type Req,
  type StatKey,
  type StoryEvent,
  type StoryMeta,
  type StoryRewards,
  type StoryRun,
} from './types';

export const EVENTS: StoryEvent[] = PHAM_EVENTS;
const EVENT_MAP = new Map(EVENTS.map((e) => [e.id, e]));
const ENDING_MAP = new Map(ENDINGS.map((e) => [e.id, e]));

export function getEvent(id: string): StoryEvent | undefined {
  return EVENT_MAP.get(id);
}
export function getEnding(id: string): Ending | undefined {
  return ENDING_MAP.get(id);
}

export interface GameCtx {
  /** Cultivation stage (1..10) of the main path. */
  stage: number;
  /** Cultivation level (1..35). */
  level: number;
}

function nextRand(run: StoryRun): number {
  // mulberry32
  run.rngState = (run.rngState + 0x6d2b79f5) | 0;
  let t = run.rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function createRun(
  name: string,
  backgroundId: string,
  traitIds: string[],
  seed: number,
): { run: StoryRun; rewards: StoryRewards } {
  const bg = BACKGROUNDS.find((b) => b.id === backgroundId) ?? BACKGROUNDS[0];
  const stats = { ...BASE_STATS };
  const apply = (mods?: Partial<Record<StatKey, number>>) => {
    if (!mods) return;
    for (const k of STAT_KEYS) stats[k] += mods[k] ?? 0;
  };
  apply(bg.stats);
  let lifespanBonus = 0;
  let checkBonus = 0;
  const chosen = traitIds.map((id) => TRAITS.find((t) => t.id === id)).filter((t): t is NonNullable<typeof t> => !!t);
  for (const t of chosen) {
    apply(t.stats);
    lifespanBonus += t.lifespanBonus ?? 0;
    checkBonus += t.checkBonus ?? 0;
  }
  for (const k of STAT_KEYS) stats[k] = Math.max(0, stats[k]);
  const run: StoryRun = {
    id: `run_${seed}_${Date.now().toString(36)}`,
    name,
    background: bg.id,
    traits: chosen.map((t) => t.id),
    age: START_AGE,
    yearProgressMs: 0,
    stats,
    flags: [...(bg.flags ?? [])],
    done: [],
    recent: [],
    log: [{ age: START_AGE, text: `${name} bắt đầu hành trình, xuất thân: ${bg.name}.`, kind: 'info' }],
    pending: null,
    speed: 1,
    paused: false,
    karma: 0,
    lifespanBonus,
    checkBonus,
    rngState: seed | 0,
    ended: null,
  };
  return { run, rewards: bg.rewards ?? {} };
}

export function effStat(run: StoryRun, key: StatKey, ctx: GameCtx): number {
  const levelBonus = key === 'the' || key === 'than' ? Math.floor(ctx.level / 5) : 0;
  return run.stats[key] + levelBonus;
}

export function checkChance(run: StoryRun, check: { stat: StatKey; dc: number }, ctx: GameCtx): number {
  const raw = 0.5 + (effStat(run, check.stat, ctx) - check.dc) * 0.07 + run.checkBonus;
  return Math.min(0.95, Math.max(0.05, raw));
}

export function reqMet(run: StoryRun, req: Req, ctx: GameCtx): boolean {
  if (req.stat && effStat(run, req.stat, ctx) < (req.min ?? 0)) return false;
  if (req.flag && !run.flags.includes(req.flag)) return false;
  if (req.notFlag && run.flags.includes(req.notFlag)) return false;
  if (req.minStage && ctx.stage < req.minStage) return false;
  return true;
}

export function describeReq(req: Req): string {
  if (req.label) return req.label;
  const parts: string[] = [];
  if (req.stat) parts.push(`${statName(req.stat)} ≥ ${req.min ?? 0}`);
  if (req.flag) parts.push('cần vật/duyên đặc biệt');
  if (req.minStage) parts.push(`cảnh giới ≥ ${req.minStage}`);
  return parts.join(', ');
}

function statName(k: StatKey): string {
  return { the: 'Thể chất', ngo: 'Ngộ tính', than: 'Thần thức', tam: 'Tâm cảnh', co: 'Cơ duyên', mi: 'Mị lực' }[k];
}

export function lifespanOf(run: StoryRun, stage: number): number {
  const base = STAGE_LIFESPAN[Math.max(0, Math.min(STAGE_LIFESPAN.length - 1, stage - 1))];
  return base + run.lifespanBonus;
}

function eligible(ev: StoryEvent, run: StoryRun, ctx: GameCtx): boolean {
  if (ev.once !== false && ev.arc === 'main' && run.done.includes(ev.id)) return false;
  if (ev.once && run.done.includes(ev.id)) return false;
  if (ev.minAge !== undefined && run.age < ev.minAge) return false;
  if (ev.maxAge !== undefined && run.age > ev.maxAge) return false;
  if (ev.minStage !== undefined && ctx.stage < ev.minStage) return false;
  if (ev.maxStage !== undefined && ctx.stage > ev.maxStage) return false;
  if (ev.needFlags?.some((f) => !run.flags.includes(f))) return false;
  if (ev.notFlags?.some((f) => run.flags.includes(f))) return false;
  return true;
}

export function pickNextEvent(run: StoryRun, ctx: GameCtx): StoryEvent | null {
  const mains = EVENTS.filter((e) => e.arc === 'main' && eligible(e, run, ctx));
  if (mains.length > 0) return mains[0];
  if (nextRand(run) > 0.45) return null;
  const pool = EVENTS.filter((e) => e.arc === 'rand' && eligible(e, run, ctx) && !run.recent.includes(e.id));
  if (pool.length === 0) return null;
  const total = pool.reduce((s, e) => s + (e.weight ?? 1), 0);
  let roll = nextRand(run) * total;
  for (const e of pool) {
    roll -= e.weight ?? 1;
    if (roll <= 0) return e;
  }
  return pool[pool.length - 1];
}

function pushLog(run: StoryRun, text: string, kind: 'info' | 'good' | 'bad' | 'event'): void {
  run.log.push({ age: run.age, text, kind });
  if (run.log.length > 80) run.log.splice(0, run.log.length - 80);
}

export function openEvent(run: StoryRun, ev: StoryEvent): void {
  run.pending = { eventId: ev.id, result: null };
  run.recent.push(ev.id);
  if (run.recent.length > 6) run.recent.shift();
  if (!run.done.includes(ev.id)) run.done.push(ev.id);
  pushLog(run, `Sự kiện: ${ev.title}`, 'event');
}

export interface TickResult {
  run: StoryRun;
  rewards: StoryRewards;
  /** True when the run just ended (old age). */
  ended: boolean;
}

export function mergeRewards(a: StoryRewards, b?: StoryRewards): StoryRewards {
  if (!b) return a;
  return {
    linhThach: (a.linhThach ?? 0) + (b.linhThach ?? 0),
    coDuyen: (a.coDuyen ?? 0) + (b.coDuyen ?? 0),
    thienCoThach: (a.thienCoThach ?? 0) + (b.thienCoThach ?? 0),
    congPhapDiem: (a.congPhapDiem ?? 0) + (b.congPhapDiem ?? 0),
  };
}

/** Advance time. Stops at the first event that needs a decision. */
export function tickRun(src: StoryRun, dtMs: number, ctx: GameCtx): TickResult {
  const run = structuredClone(src);
  if (run.ended || run.paused || run.pending) return { run: src, rewards: {}, ended: false };
  run.yearProgressMs += dtMs * run.speed;
  let ended = false;
  let guard = 0;
  while (run.yearProgressMs >= YEAR_MS && !run.pending && !run.ended && guard++ < 50) {
    run.yearProgressMs -= YEAR_MS;
    run.age += 1;
    if (run.age >= lifespanOf(run, ctx.stage)) {
      endRunInPlace(run, 'e_old_age');
      ended = true;
      break;
    }
    const ev = pickNextEvent(run, ctx);
    if (ev) {
      openEvent(run, ev);
    } else if (run.age % 10 === 0) {
      pushLog(run, 'Một thập niên lặng lẽ trôi qua trong tĩnh tu.', 'info');
    }
  }
  return { run, rewards: {}, ended };
}

function addStats(run: StoryRun, mods?: Partial<Record<StatKey, number>>): string[] {
  const notes: string[] = [];
  if (!mods) return notes;
  for (const k of STAT_KEYS) {
    const d = mods[k] ?? 0;
    if (!d) continue;
    run.stats[k] = Math.max(0, Math.min(40, run.stats[k] + d));
    notes.push(`${statName(k)} ${d > 0 ? '+' : ''}${d}`);
  }
  return notes;
}

function applyOutcome(run: StoryRun, o: Outcome): StoryRewards {
  const notes = addStats(run, o.stats);
  for (const f of o.flags ?? []) if (!run.flags.includes(f)) run.flags.push(f);
  if (o.clearFlags) run.flags = run.flags.filter((f) => !o.clearFlags!.includes(f));
  if (o.karma) run.karma += o.karma;
  if (o.years) run.age += o.years;
  const suffix = notes.length ? ` (${notes.join(', ')})` : '';
  const bad = (o.stats && Object.values(o.stats).some((v) => (v ?? 0) < 0)) || !!o.die;
  pushLog(run, `${o.text}${suffix}`, bad ? 'bad' : 'good');
  return o.rewards ?? {};
}

export interface ChooseResult {
  run: StoryRun;
  rewards: StoryRewards;
}

export function chooseOption(src: StoryRun, idx: number, ctx: GameCtx): ChooseResult | null {
  if (!src.pending || src.pending.result) return null;
  const ev = getEvent(src.pending.eventId);
  const choice: Choice | undefined = ev?.choices[idx];
  if (!ev || !choice) return null;
  if (choice.req?.some((r) => !reqMet(src, r, ctx))) return null;
  const run = structuredClone(src);
  let outcome = choice.pass;
  let passed: boolean | null = null;
  let chance: number | null = null;
  if (choice.check) {
    chance = checkChance(run, choice.check, ctx);
    passed = nextRand(run) < chance;
    if (!passed && choice.fail) outcome = choice.fail;
    else if (!passed) outcome = { text: 'Việc không thành, ngươi tay trắng ra về.' };
  }
  const rewards = applyOutcome(run, outcome);
  run.pending = {
    eventId: ev.id,
    result: { text: outcome.text, passed, chance, next: outcome.next, die: outcome.die },
  };
  return { run, rewards };
}

export function endRunInPlace(run: StoryRun, endingId: string): void {
  const ending = getEnding(endingId);
  pushLog(run, `Kết cục: ${ending?.title ?? endingId}`, 'event');
  run.pending = null;
  run.ended = { endingId, legacyGain: 0, newEnding: false };
}

export interface ContinueResult {
  run: StoryRun;
  /** Set when the run ended and legacy must be settled by the store. */
  ended: boolean;
}

export function continueRun(src: StoryRun, ctx: GameCtx): ContinueResult {
  if (!src.pending?.result) return { run: src, ended: false };
  const run = structuredClone(src);
  const res = run.pending!.result!;
  run.pending = null;
  if (res.die) {
    endRunInPlace(run, res.die);
    return { run, ended: true };
  }
  if (res.next) {
    const nxt = getEvent(res.next);
    if (nxt) openEvent(run, nxt);
  }
  if (run.age >= lifespanOf(run, ctx.stage) && !run.ended) {
    endRunInPlace(run, 'e_old_age');
    return { run, ended: true };
  }
  return { run, ended: false };
}

/** Settle the legacy points for a finished run and unlock rewards. */
export function settleEnding(run: StoryRun, meta: StoryMeta, ctx: GameCtx): { run: StoryRun; meta: StoryMeta } {
  if (!run.ended || run.ended.legacyGain > 0) return { run, meta };
  const ending = getEnding(run.ended.endingId);
  const isNew = !meta.endings.includes(run.ended.endingId);
  const gain =
    Math.floor(run.age / 10) + ctx.stage * 5 + (ending?.bonus ?? 0) + (isNew ? 20 : 0) + Math.max(0, Math.floor(run.karma / 2));
  const nextMeta: StoryMeta = {
    ...meta,
    legacy: meta.legacy + gain,
    totalRuns: meta.totalRuns + 1,
    endings: isNew ? [...meta.endings, run.ended.endingId] : meta.endings,
    backgrounds: [...meta.backgrounds],
    traits: [...meta.traits],
    gates: [...meta.gates],
  };
  if (ending?.unlockBackground && !nextMeta.backgrounds.includes(ending.unlockBackground)) {
    nextMeta.backgrounds.push(ending.unlockBackground);
  }
  if (ending?.unlockTrait && !nextMeta.traits.includes(ending.unlockTrait)) {
    nextMeta.traits.push(ending.unlockTrait);
  }
  if (ending?.gate && !nextMeta.gates.includes(ending.gate)) nextMeta.gates.push(ending.gate);
  const nextRun = structuredClone(run);
  nextRun.ended = { endingId: run.ended.endingId, legacyGain: Math.max(1, gain), newEnding: isNew };
  return { run: nextRun, meta: nextMeta };
}
