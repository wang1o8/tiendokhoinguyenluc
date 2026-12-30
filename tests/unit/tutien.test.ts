import { describe, expect, it } from 'vitest';
import { BACKGROUNDS, ENDINGS, LOCATIONS, SECTS } from '../../src/tuTien/data';
import {
  advanceSeason,
  commitDiceOutcome,
  computeDerived,
  createNewRun,
  getSuccessPct,
  openStoryEvent,
  resolveChoiceWithRoll,
  rollInitialStats,
  settleEnding,
} from '../../src/tuTien/engine';
import { STORY_EVENTS } from '../../src/tuTien/events';

describe('tu tien lo engine (Pham Nhan ink-wash)', () => {
  it('validates event endings and location connections', () => {
    const endIds = new Set(ENDINGS.map((e) => e.id));
    for (const ev of STORY_EVENTS) {
      for (const ch of ev.choices) {
        if (ch.pass.die) expect(endIds.has(ch.pass.die)).toBe(true);
        if (ch.fail?.die) expect(endIds.has(ch.fail.die)).toBe(true);
      }
    }
    const locIds = new Set(LOCATIONS.map((l) => l.id));
    for (const s of SECTS) expect(locIds.has(s.locationId)).toBe(true);
    for (const b of BACKGROUNDS) expect(locIds.has(b.startLocation)).toBe(true);
  });

  it('creates run with valid rolled stats and derived attributes', () => {
    const { stats, thienTuPct } = rollInitialStats('son_thon', ['can_than']);
    const run = createNewRun({
      name: 'Hàn Lập',
      gender: 'male',
      mode: 'custom',
      backgroundId: 'son_thon',
      talentIds: ['can_than'],
      stats,
      thienTuPct,
    });
    const d = computeDerived(run);
    expect(d.hpMax).toBeGreaterThan(100);
    expect(d.atk).toBeGreaterThan(15);
    expect(run.linhThach).toBeGreaterThan(0);
    expect(run.rerollTokens).toBeGreaterThanOrEqual(2);
  });

  it('supports d20 roll, nat 20 crit, nat 1 fumble, and commits outcome', () => {
    const { stats, thienTuPct } = rollInitialStats('son_thon', []);
    const run = createNewRun({
      name: 'Test',
      gender: 'male',
      mode: 'custom',
      backgroundId: 'son_thon',
      talentIds: [],
      stats,
      thienTuPct,
    });
    const ev = STORY_EVENTS.find((e) => e.id === 'ev_son_thon')!;
    openStoryEvent(run, ev);

    // Forced nat 20
    resolveChoiceWithRoll(run, ev.choices[0], 0, 20);
    expect(run.activeEvent?.dice?.isCrit).toBe(true);
    expect(run.activeEvent?.dice?.passed).toBe(true);
    commitDiceOutcome(run);
    expect(run.flags).toContain('has_bottle');
    expect(run.activeEvent?.outcomeTone).toBe('crit');

    // Forced nat 1
    openStoryEvent(run, ev);
    resolveChoiceWithRoll(run, ev.choices[0], 0, 1);
    expect(run.activeEvent?.dice?.isFumble).toBe(true);
    expect(run.activeEvent?.dice?.passed).toBe(false);
    commitDiceOutcome(run);
    expect(run.activeEvent?.outcomeTone).toBe('fumble');
  });

  it('computes success pct in [5, 95] and settles ending legacy once', () => {
    const { stats, thienTuPct } = rollInitialStats('son_thon', []);
    const run = createNewRun({
      name: 'Test',
      gender: 'male',
      mode: 'custom',
      backgroundId: 'son_thon',
      talentIds: [],
      stats,
      thienTuPct,
    });
    expect(getSuccessPct(run, 'khi_van', 99)).toBe(5);
    expect(getSuccessPct(run, 'khi_van', -20)).toBe(95);

    run.age = run.maxAge - 1;
    advanceSeason(run, 4);
    expect(run.ending?.endingId).toBe('e_old_age');

    const meta = {
      legacy: 0,
      totalRuns: 0,
      bestStage: 1 as const,
      endings: [] as string[],
      unlockedBackgrounds: ['son_thon'],
      unlockedTalents: ['can_than'],
      openedGates: [] as string[],
    };
    const res = settleEnding(run, meta);
    expect(res.meta.legacy).toBeGreaterThan(20);
    expect(res.meta.endings).toContain('e_old_age');
    const again = settleEnding(res.run, res.meta);
    expect(again.meta.legacy).toBe(res.meta.legacy);
  });
});
