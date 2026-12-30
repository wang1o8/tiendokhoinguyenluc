import { describe, expect, it } from 'vitest';
import { ENDINGS, YEAR_MS } from '../../src/story/content';
import {
  EVENTS,
  checkChance,
  chooseOption,
  continueRun,
  createRun,
  getEnding,
  getEvent,
  settleEnding,
  tickRun,
} from '../../src/story/engine';
import type { StoryMeta } from '../../src/story/types';

const ctx = { stage: 1, level: 1 };
const meta = (): StoryMeta => ({ legacy: 0, totalRuns: 0, endings: [], backgrounds: ['farm'], traits: [], gates: [] });

describe('story data', () => {
  it('has unique event ids and valid references', () => {
    const ids = new Set(EVENTS.map((e) => e.id));
    expect(ids.size).toBe(EVENTS.length);
    for (const e of EVENTS) {
      for (const c of e.choices) {
        for (const o of [c.pass, c.fail]) {
          if (!o) continue;
          if (o.next) expect(ids.has(o.next)).toBe(true);
          if (o.die) expect(getEnding(o.die)).toBeDefined();
        }
      }
    }
    expect(ENDINGS.length).toBeGreaterThan(5);
  });
});

describe('story engine', () => {
  it('opens the first village event after one year', () => {
    const { run } = createRun('Test', 'farm', ['cautious'], 123);
    const res = tickRun(run, YEAR_MS + 1, ctx);
    expect(res.run.age).toBe(11);
    expect(res.run.pending?.eventId).toBe('m_village');
  });

  it('applies choice outcomes and continues', () => {
    const { run } = createRun('Test', 'farm', [], 7);
    const opened = tickRun(run, YEAR_MS + 1, ctx).run;
    const before = opened.stats.the;
    const chosen = chooseOption(opened, 0, ctx)!;
    expect(chosen.run.stats.the).toBe(before + 1);
    const next = continueRun(chosen.run, ctx);
    expect(next.run.pending).toBeNull();
  });

  it('clamps check chance and blocks unmet requirements', () => {
    const { run } = createRun('Test', 'farm', [], 1);
    expect(checkChance(run, { stat: 'the', dc: 99 }, ctx)).toBe(0.05);
    expect(checkChance(run, { stat: 'the', dc: -99 }, ctx)).toBe(0.95);
    const ev = getEvent('m_mo_betray')!;
    run.pending = { eventId: ev.id, result: null };
    expect(chooseOption(run, 0, ctx)).toBeNull(); // needs the bottle flag
  });

  it('ends by old age and settles legacy once', () => {
    const { run } = createRun('Test', 'farm', [], 5);
    run.age = 69;
    const res = tickRun(run, YEAR_MS + 1, ctx);
    expect(res.ended).toBe(true);
    expect(res.run.ended?.endingId).toBe('e_old_age');
    const settled = settleEnding(res.run, meta(), ctx);
    expect(settled.meta.legacy).toBeGreaterThan(0);
    expect(settled.meta.endings).toContain('e_old_age');
    const again = settleEnding(settled.run, settled.meta, ctx);
    expect(again.meta.legacy).toBe(settled.meta.legacy);
  });

  it('plays a long deterministic life without stalling', () => {
    const { run } = createRun('Test', 'clan', ['lucky'], 99);
    let cur = run;
    const stage = { stage: 3, level: 12 };
    for (let i = 0; i < 400 && !cur.ended; i++) {
      cur = tickRun(cur, YEAR_MS + 1, stage).run;
      if (cur.pending) {
        const ev = getEvent(cur.pending.eventId)!;
        const idx = Math.max(0, ev.choices.findIndex((c) => !c.req));
        const r = chooseOption(cur, idx, stage);
        if (r) cur = continueRun(r.run, stage).run;
      }
    }
    expect(cur.ended !== null || cur.age > 20).toBe(true);
  });
});


