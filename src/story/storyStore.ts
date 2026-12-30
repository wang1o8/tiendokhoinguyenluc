import { useSyncExternalStore } from 'react';
import { getStageForLevel, setRealmNameTheme } from '../data/realms';
import { gameStore } from '../engine/useGameStore';
import { BACKGROUNDS, PHAM_REALM_NAMES, TRAITS, YEAR_MS } from './content';
import {
  chooseOption,
  continueRun,
  createRun,
  openEvent,
  settleEnding,
  tickRun,
  getEvent,
  type GameCtx,
} from './engine';
import type { StoryMeta, StoryRewards, StoryRun, StoryState } from './types';

const SAVE_KEY = 'nhatniem.story.v1';

function defaultMeta(): StoryMeta {
  return {
    legacy: 0,
    totalRuns: 0,
    endings: [],
    backgrounds: ['farm', 'merchant', 'orphan'],
    traits: ['cautious', 'diligent'],
    gates: [],
  };
}

function load(): StoryState {
  const fallback: StoryState = { version: 1, meta: defaultMeta(), run: null };
  if (typeof localStorage === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<StoryState>;
    if (!parsed || parsed.version !== 1 || !parsed.meta) return fallback;
    return { version: 1, meta: { ...defaultMeta(), ...parsed.meta }, run: parsed.run ?? null };
  } catch {
    return fallback;
  }
}

class StoryStoreManager {
  private state: StoryState = load();
  private listeners = new Set<() => void>();
  private timer: ReturnType<typeof setInterval> | null = null;
  private lastTick = Date.now();
  private lastSave = 0;

  constructor() {
    setRealmNameTheme((stage) => PHAM_REALM_NAMES[stage] ?? null);
  }

  getSnapshot = (): StoryState => this.state;

  subscribe = (l: () => void): (() => void) => {
    this.listeners.add(l);
    return () => this.listeners.delete(l);
  };

  startLoop(): void {
    if (this.timer || typeof window === 'undefined') return;
    this.lastTick = Date.now();
    this.timer = setInterval(() => this.tick(), 250);
  }

  ctx(): GameCtx {
    const g = gameStore.getState();
    const level = g.created ? g.cultivation[g.cultivation.primaryPath].level : 1;
    return { level, stage: getStageForLevel(level).stage };
  }

  private commit(next: StoryState, persist = true): void {
    this.state = next;
    if (persist && typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem(SAVE_KEY, JSON.stringify(next));
        this.lastSave = Date.now();
      } catch {
        /* storage full or unavailable */
      }
    }
    for (const l of this.listeners) l();
  }

  private grant(r: StoryRewards): void {
    if (r.linhThach || r.coDuyen || r.thienCoThach || r.congPhapDiem) gameStore.applyStoryRewards(r);
  }

  tick(): void {
    const now = Date.now();
    const dt = Math.min(2000, now - this.lastTick);
    this.lastTick = now;
    const run = this.state.run;
    if (!run || run.ended || run.paused || run.pending || !gameStore.getState().created) return;
    const res = tickRun(run, dt, this.ctx());
    let next: StoryState = { ...this.state, run: res.run };
    if (res.ended) next = { ...next, ...this.settleFrom(res.run) };
    const changed = res.run.age !== run.age || res.run.pending !== run.pending || res.ended;
    this.commit(next, changed || now - this.lastSave > 5000);
  }

  private settleFrom(run: StoryRun): Pick<StoryState, 'meta' | 'run'> {
    const { run: r, meta } = settleEnding(run, this.state.meta, this.ctx());
    return { meta, run: r };
  }

  startRun(backgroundId: string, traitIds: string[]): boolean {
    const g = gameStore.getState();
    if (!g.created || this.state.run) return false;
    const meta = this.state.meta;
    if (!meta.backgrounds.includes(backgroundId)) return false;
    const traits = traitIds.filter((t) => meta.traits.includes(t)).slice(0, 2);
    const { run, rewards } = createRun(g.daoName, backgroundId, traits, Math.floor(Math.random() * 2 ** 31));
    this.grant(rewards);
    this.lastTick = Date.now();
    this.commit({ ...this.state, run });
    return true;
  }

  choose(idx: number): void {
    const run = this.state.run;
    if (!run) return;
    const res = chooseOption(run, idx, this.ctx());
    if (!res) return;
    this.grant(res.rewards);
    this.commit({ ...this.state, run: res.run });
  }

  proceed(): void {
    const run = this.state.run;
    if (!run) return;
    const res = continueRun(run, this.ctx());
    this.lastTick = Date.now();
    if (res.ended) {
      this.commit({ ...this.state, ...this.settleFrom(res.run) });
    } else {
      this.commit({ ...this.state, run: res.run });
    }
  }

  setSpeed(speed: 1 | 3 | 10): void {
    if (!this.state.run) return;
    this.commit({ ...this.state, run: { ...this.state.run, speed } });
  }

  togglePause(): void {
    if (!this.state.run) return;
    this.commit({ ...this.state, run: { ...this.state.run, paused: !this.state.run.paused } });
  }

  /** Skip the year timer: instantly jump to the next year. */
  advanceYear(): void {
    const run = this.state.run;
    if (!run || run.pending || run.ended) return;
    const res = tickRun({ ...run, paused: false }, YEAR_MS / Math.max(1, run.speed), this.ctx());
    let next: StoryState = { ...this.state, run: { ...res.run, paused: run.paused } };
    if (res.ended) next = { ...next, ...this.settleFrom(res.run) };
    this.commit(next);
  }

  /** Abandon the current life (counts as an early death, still pays out a small legacy). */
  abandon(): void {
    const run = this.state.run;
    if (!run || run.ended) return;
    const copy = structuredClone(run);
    copy.pending = null;
    copy.ended = { endingId: 'e_abandon', legacyGain: 0, newEnding: false };
    this.commit({ ...this.state, ...this.settleFrom(copy) });
  }

  /** After the epilogue: reincarnate (back to the start screen). */
  reincarnate(): void {
    if (!this.state.run?.ended) return;
    this.commit({ ...this.state, run: null });
  }

  buyUnlock(kind: 'background' | 'trait', id: string): boolean {
    const meta = this.state.meta;
    const item =
      kind === 'background' ? BACKGROUNDS.find((b) => b.id === id) : TRAITS.find((t) => t.id === id);
    if (!item) return false;
    const owned = kind === 'background' ? meta.backgrounds : meta.traits;
    if (owned.includes(id) || meta.legacy < item.cost) return false;
    const next: StoryMeta = {
      ...meta,
      legacy: meta.legacy - item.cost,
      backgrounds: kind === 'background' ? [...meta.backgrounds, id] : meta.backgrounds,
      traits: kind === 'trait' ? [...meta.traits, id] : meta.traits,
    };
    this.commit({ ...this.state, meta: next });
    return true;
  }

  /** Test helper: forces an event open (used by e2e/debug). */
  debugOpenEvent(id: string): void {
    const run = this.state.run;
    const ev = getEvent(id);
    if (!run || !ev) return;
    const copy = structuredClone(run);
    openEvent(copy, ev);
    this.commit({ ...this.state, run: copy });
  }
}

export const storyStore = new StoryStoreManager();
storyStore.startLoop();

export function useStoryStore(): StoryState & { store: StoryStoreManager } {
  const snap = useSyncExternalStore(storyStore.subscribe, storyStore.getSnapshot, storyStore.getSnapshot);
  return { ...snap, store: storyStore };
}
