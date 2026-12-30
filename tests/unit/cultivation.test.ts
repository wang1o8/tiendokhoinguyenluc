import { describe, expect, it } from 'vitest';
import {
  CALC_CONSTANTS,
  DUJIE_ATTACK_LIST,
  getSubLayerExpRequired,
} from '../../src/data/realms';
import { addItemToInventory } from '../../src/engine/crafting';
import {
  attemptBreakthrough,
  queueBreakthroughPill,
  resolveTribulation,
  startTribulation,
  stepTribulationStrike,
  tickCultivation,
  triggerYunqi,
  upgradeHouseEnergy,
} from '../../src/engine/cultivation';
import {
  calcBreakthroughChance,
  calcDujieBaseDamage,
  calcDujieStrikeDamage,
} from '../../src/engine/formulas';
import { rollPercent } from '../../src/engine/rng';
import { createInitialGameState } from '../../src/engine/save';
import type { GameState } from '../../src/types/game';

function findSeedForRoll(targetSuccess: boolean, chancePct: number): number {
  for (let seed = 1; seed < 50000; seed++) {
    const { value } = rollPercent(seed, chancePct);
    if (value === targetSuccess) return seed;
  }
  throw new Error(`Could not find seed for target=${targetSuccess} at chance=${chancePct}`);
}

describe('Cultivation Ticking, Yunqi & Tụ Linh Trận', () => {
  it('ticks passive Qi and advances Đạo Niên at 15s per Đạo Niên', () => {
    const t0 = 1_000_000;
    let state = createInitialGameState('Tu Sĩ', 'male', 'ti', t0);
    expect(state.cultivation.daoNien).toBe(1);

    // 15,000 ms => +1 Đạo Niên, +30 exp (2/sec * 15s)
    const res1 = tickCultivation(state, 15_000, t0 + 15_000);
    expect(res1.ok).toBe(true);
    expect(res1.state.cultivation.daoNien).toBe(2);
    expect(res1.state.cultivation.daoNienProgressMs).toBe(0);
    expect(res1.state.cultivation.ti.exp).toBe(30);
    expect(res1.state.cultivation.fa.exp).toBe(0);

    // Partial progress accumulates across ticks (10s + 5s = +1 Đạo Niên)
    const res2 = tickCultivation(res1.state, 10_000, t0 + 25_000);
    expect(res2.state.cultivation.daoNien).toBe(2);
    expect(res2.state.cultivation.daoNienProgressMs).toBe(10_000);
    const res3 = tickCultivation(res2.state, 5_000, t0 + 30_000);
    expect(res3.state.cultivation.daoNien).toBe(3);

    // Punish halves cultivation speed while nowMs < punishUntil
    state = {
      ...res3.state,
      cultivation: {
        ...res3.state.cultivation,
        ti: { ...res3.state.cultivation.ti, exp: 0, punishUntil: t0 + 50_000 },
      },
    };
    const punished = tickCultivation(state, 10_000, t0 + 40_000);
    expect(punished.state.cultivation.ti.exp).toBe(10); // 1/sec * 10s
  });

  it('triggers Thổ Nạp (triggerYunqi), increments counters, and emits SFX_yunqi_fb / SFX_tuna_*', () => {
    const t0 = 2_000_000;
    const base = createInitialGameState('Pháp Tu', 'female', 'fa', t0);
    let saw1x = false;
    let saw2x = false;
    let saw5x = false;
    let saw10x = false;
    let cur: GameState = base;

    for (let i = 0; i < 300; i++) {
      const res = triggerYunqi(cur, t0 + i * 100);
      expect(res.ok).toBe(true);
      const sfxCues = res.events.filter((e) => e.type === 'SFX').map((e) => e.cue);
      const vfxEffects = res.events.filter((e) => e.type === 'VFX').map((e) => e.effect);

      expect(sfxCues).toContain('SFX_yunqi_fb');
      expect(sfxCues).toContain('UI_tunaCollect');
      expect(vfxEffects).toContain('UI_xiuwei_buff_mp');
      expect(vfxEffects).toContain('ef_UI_mpjingyan');

      const mult = res.state.cultivation.lastYunqiMult;
      if (mult === 1) saw1x = true;
      if (mult === 2) {
        saw2x = true;
        expect(sfxCues).toContain('SFX_tuna_3x');
      }
      if (mult === 5) {
        saw5x = true;
        expect(sfxCues).toContain('SFX_tuna_5x');
      }
      if (mult === 10) {
        saw10x = true;
        expect(sfxCues).toContain('SFX_tuna_10x');
      }
      cur = res.state;
      if (saw1x && saw2x && saw5x && saw10x) break;
    }

    expect(saw1x).toBe(true);
    expect(saw2x).toBe(true);
    expect(saw5x).toBe(true);
    expect(saw10x).toBe(true);
    expect(cur.cultivation.yunqiCount).toBe(cur.quests.yunqiUsed);
    expect(cur.cultivation.fa.exp).toBeGreaterThan(0);
  });

  it('upgrades Tụ Linh Trận house energy with Linh Thạch', () => {
    const t0 = 1_000_000;
    const state = createInitialGameState('Linh Trận', 'male', 'ti', t0);
    const res = upgradeHouseEnergy(state, t0);
    expect(res.ok).toBe(true);
    expect(res.state.house.energyLevel).toBe(2);
    expect(res.state.house.houseEnergy).toBe(CALC_CONSTANTS.defaultHouseEnergy + 45);
    expect(res.state.currencies.linhThach).toBe(400);
  });
});

describe('Sub-Layers, Breakthroughs, Pity Cap & Punishment Mitigation', () => {
  it('advances sub-layers on Lv 12+ before attempting level breakthrough', () => {
    const t0 = 3_000_000;
    let state = createInitialGameState('Đoàn Cốt', 'male', 'ti', t0);
    state.cultivation.ti.level = 13;
    state.cultivation.ti.subLayer = 0;

    // Lv 13 has subLevelNum = 3, so subLayer 0 -> 1 -> 2 are sub-layer breakthroughs
    for (let s = 0; s < 2; s++) {
      const req = getSubLayerExpRequired(13, s);
      state.cultivation.ti.exp = req + 100;
      const res = attemptBreakthrough(state, 'ti', t0 + s * 1000);
      expect(res.ok).toBe(true);
      expect(res.state.cultivation.ti.level).toBe(13);
      expect(res.state.cultivation.ti.subLayer).toBe(s + 1);
      expect(res.state.cultivation.ti.exp).toBe(100);
      const sfx = res.events.filter((e) => e.type === 'SFX').map((e) => e.cue);
      expect(sfx).toContain('SFX_xiaotupo');
      expect(sfx).toContain('SFX_tupoSuccess_fb');
      state = res.state;
    }

    // At subLayer 2 (subLevelNum - 1), next breakthrough attempts Lv 13 -> 14
    const reqFinal = getSubLayerExpRequired(13, 2);
    state.cultivation.ti.exp = reqFinal;
    state.rngSeed = findSeedForRoll(true, 45); // Lv 13 base rate is 45%
    const lvUp = attemptBreakthrough(state, 'ti', t0 + 5000);
    expect(lvUp.ok).toBe(true);
    expect(lvUp.state.cultivation.ti.level).toBe(14);
    expect(lvUp.state.cultivation.ti.subLayer).toBe(0);
  });

  it('queues breakthrough pills (add_rates, capped at max_rates) and guarantees pity breakthrough at unluckyUpperLimit', () => {
    const t0 = 4_000_000;
    let state = createInitialGameState('Luyện Phủ', 'male', 'ti', t0);
    state.cultivation.ti.level = 12; // Base 55%, add 20%, max 100%, pityCap 2, pillId 63252
    state.cultivation.ti.subLayer = 1;
    state.inventory = addItemToInventory(state.inventory, 63252, 5);

    const q1 = queueBreakthroughPill(state, 'ti', t0);
    expect(q1.ok).toBe(true);
    expect(q1.state.cultivation.ti.breakthroughPillsQueued).toBe(1);
    const c1 = calcBreakthroughChance('ti', 12, 0, 1);
    expect(c1.chancePct).toBe(75);

    const q2 = queueBreakthroughPill(q1.state, 'ti', t0 + 100);
    const q3 = queueBreakthroughPill(q2.state, 'ti', t0 + 200);
    expect(q3.state.cultivation.ti.breakthroughPillsQueued).toBe(3); // 55 + 60 -> capped at 100
    const q4 = queueBreakthroughPill(q3.state, 'ti', t0 + 300);
    expect(q4.ok).toBe(false); // Already at maxRate

    // Test pity guarantee: Lv 12 failStreak = 1 fails, failStreak = 2 forces 100%
    let pityState = createInitialGameState('Pity', 'male', 'ti', t0);
    pityState.cultivation.ti.level = 12;
    pityState.cultivation.ti.subLayer = 1;
    pityState.cultivation.ti.exp = getSubLayerExpRequired(12, 1);
    pityState.rngSeed = findSeedForRoll(false, 55);

    const fail1 = attemptBreakthrough(pityState, 'ti', t0);
    expect(fail1.ok).toBe(false);
    expect(fail1.state.cultivation.ti.failStreak).toBe(1);

    const s2 = {
      ...fail1.state,
      cultivation: {
        ...fail1.state.cultivation,
        ti: { ...fail1.state.cultivation.ti, exp: getSubLayerExpRequired(12, 1) },
      },
      rngSeed: findSeedForRoll(false, 55),
    };
    const fail2 = attemptBreakthrough(s2, 'ti', t0 + 1000);
    expect(fail2.ok).toBe(false);
    expect(fail2.state.cultivation.ti.failStreak).toBe(2); // == pityCap (2)

    // Even with a seed that rolls > 55% (e.g. rollPercent < 55 is false), pity forces 100% success!
    const s3 = {
      ...fail2.state,
      cultivation: {
        ...fail2.state.cultivation,
        ti: { ...fail2.state.cultivation.ti, exp: getSubLayerExpRequired(12, 1) },
      },
      rngSeed: findSeedForRoll(false, 99),
    };
    const guaranteed = attemptBreakthrough(s3, 'ti', t0 + 2000);
    expect(guaranteed.ok).toBe(true);
    expect(guaranteed.state.cultivation.ti.level).toBe(13);
    expect(guaranteed.state.cultivation.ti.failStreak).toBe(0);
  });

  it.each([
    { level: 11, subLayer: 0, pillId: 63251, quality: 'white' as const, basePunish: 90, reducePct: 40 },
    { level: 12, subLayer: 1, pillId: 63252, quality: 'green' as const, basePunish: 133, reducePct: 55 },
    { level: 15, subLayer: 3, pillId: 63253, quality: 'blue' as const, basePunish: 8000, reducePct: 70 },
    { level: 18, subLayer: 5, pillId: 63254, quality: 'purple' as const, basePunish: 40000, reducePct: 85 },
    { level: 21, subLayer: 7, pillId: 63255, quality: 'orange' as const, basePunish: 117333, reducePct: 100 },
  ])(
    'mitigates fail punishment by $reducePct% for $quality pill at Lv $level',
    ({ level, subLayer, pillId, basePunish, reducePct }) => {
      const t0 = 5_000_000;
      let state = createInitialGameState('Giảm Phạt', 'male', 'ti', t0);
      state.cultivation.ti.level = level;
      state.cultivation.ti.subLayer = subLayer;
      state.cultivation.ti.exp = getSubLayerExpRequired(level, subLayer);
      state.inventory = addItemToInventory(state.inventory, pillId, 1);

      const q = queueBreakthroughPill(state, 'ti', t0);
      expect(q.ok).toBe(true);

      const chanceInfo = calcBreakthroughChance('ti', level, 0, 1);
      // Skip if chance >= 100 (none of these 5 have 100% with 1 pill)
      expect(chanceInfo.chancePct).toBeLessThan(100);
      const failSeed = findSeedForRoll(false, chanceInfo.chancePct);

      const res = attemptBreakthrough({ ...q.state, rngSeed: failSeed }, 'ti', t0);
      expect(res.ok).toBe(false);
      expect(res.events.some((e) => e.type === 'SFX' && e.cue === 'SFX_tupofail_fb')).toBe(true);

      const expectedPunishSec = Math.round(basePunish * (1 - reducePct / 100));
      if (expectedPunishSec === 0) {
        expect(res.state.cultivation.ti.punishUntil).toBe(0);
      } else {
        expect(res.state.cultivation.ti.punishUntil).toBe(t0 + expectedPunishSec * 1000);
      }
    },
  );

  it('supports Stage 6-10 fallback defaults and Lv 15 dual-path unlock', () => {
    const t0 = 6_000_000;
    // Stage 6..10 fallback pity & chance check
    for (const lv of [21, 24, 27, 30, 33, 35]) {
      const info = calcBreakthroughChance('fa', lv, 0, 1);
      expect(info.addRate).toBeGreaterThan(0);
      expect(info.maxRate).toBeGreaterThan(0);
      expect(info.pityCap).toBeGreaterThanOrEqual(3);
      expect(info.punishSec).toBeGreaterThan(0);
    }

    // Cannot cultivate secondary path before dualPathUnlocked
    const single = createInitialGameState('Đơn Tu', 'male', 'ti', t0);
    single.cultivation.fa.exp = 100;
    const blocked = attemptBreakthrough(single, 'fa', t0);
    expect(blocked.ok).toBe(false);

    // Reaching Lv 15 via Độ Kiếp unlocks dualPathUnlocked
    let lv14 = createInitialGameState('Song Tu', 'male', 'ti', t0);
    lv14.cultivation.ti.level = 14;
    lv14.cultivation.ti.subLayer = 3;
    lv14.cultivation.ti.exp = getSubLayerExpRequired(14, 3);
    lv14.cultivation.bonusPhysique = 25000; // +100k HP / defense / etc. via inner skill or gear
    lv14.skills.innerSkills = { 1006: 10 }; // +100% HP/MP max so player survives 9 strikes
    const tribStart = attemptBreakthrough(lv14, 'ti', t0);
    expect(tribStart.ok).toBe(true);
    expect(tribStart.state.tribulation?.active).toBe(true);

    const passed = resolveTribulation(tribStart.state, t0 + 5000);
    expect(passed.ok).toBe(true);
    expect(passed.state.cultivation.ti.level).toBe(15);
    expect(passed.state.cultivation.dualPathUnlocked).toBe(true);

    // Now secondary path (fa) can advance!
    const dualFa = {
      ...passed.state,
      cultivation: {
        ...passed.state.cultivation,
        fa: { ...passed.state.cultivation.fa, exp: 10 },
      },
    };
    const faUp = attemptBreakthrough(dualFa, 'fa', t0 + 6000);
    expect(faUp.ok).toBe(true);
    expect(faUp.state.cultivation.fa.level).toBe(2);
  });

  it('triggers Lv 35 Phi Thăng Độ Kiếp and ascends on survival', () => {
    const t0 = 7_000_000;
    const lv35 = createInitialGameState('Chí Tôn', 'female', 'fa', t0);
    lv35.cultivation.dualPathUnlocked = true;
    lv35.cultivation.ti.level = 35;
    lv35.cultivation.fa.level = 35;
    lv35.cultivation.fa.subLayer = 19;
    lv35.cultivation.fa.exp = getSubLayerExpRequired(35, 19);
    // Boost HP/MP via inner skills & equip so character survives 9-strike Phi Thăng
    lv35.skills.innerSkills = { 1001: 10, 1002: 10, 1006: 10, 1008: 10 };
    lv35.equipped.armor = {
      uid: 'phi_thang_armor',
      itemId: 30804,
      name: 'Tiên Giáp Chí Tôn',
      category: 'equip',
      quality: 'orange',
      quantity: 1,
      slotType: 'armor',
      stats: { hp_max: 20_000_000_000, mp_max: 15_000_000_000 },
    };

    const start = attemptBreakthrough(lv35, 'fa', t0);
    expect(start.ok).toBe(true);
    expect(start.state.tribulation?.active).toBe(true);
    expect(start.state.tribulation?.toLevel).toBe(35);

    const done = resolveTribulation(start.state, t0 + 10_000);
    expect(done.ok).toBe(true);
    expect(done.state.cultivation.ascended).toBe(true);
    expect(done.state.tribulation?.status).toBe('passed');
    expect(done.state.tribulation?.strikes).toHaveLength(9);
  });
});

describe('9-Strike Độ Kiếp Tribulation Math, Shield & Outcomes', () => {
  it('verifies all 9 strikes with dujie_attack_list, leijie_power, 0.5 MP shield absorption, and survival', () => {
    const t0 = 8_000_000;
    const state = createInitialGameState('Độ Kiếp Giả', 'male', 'ti', t0);
    state.cultivation.ti.level = 14;
    state.cultivation.ti.subLayer = 3;
    state.cultivation.ti.exp = getSubLayerExpRequired(14, 3);
    // Add enough HP/MP via inner skill + gear to survive all 9 strikes cleanly
    state.skills.innerSkills = { 1001: 10, 1006: 10 }; // +150% HP, +100% MP

    const started = startTribulation(state, 'ti', t0);
    expect(started.ok).toBe(true);
    expect(started.events.some((e) => e.type === 'BGM' && e.cue === 'BGM_BattleBoss')).toBe(true);
    expect(started.events.some((e) => e.type === 'AMB' && e.cue === 'Amb_dujie_loop')).toBe(true);

    const expectedBase = calcDujieBaseDamage('ti', 14, 4);
    expect(started.state.tribulation?.baseDamage).toBeCloseTo(expectedBase, 5);

    let cur = started.state;
    for (let i = 0; i < 9; i++) {
      const prevHp = cur.combat.playerHp;
      const prevMp = cur.combat.playerMp;
      const stepRes = stepTribulationStrike(cur, t0 + (i + 1) * 600);
      expect(stepRes.ok).toBe(true);

      const expectedRaw = calcDujieStrikeDamage(expectedBase, i);
      const expectedShieldAbs = Math.min(expectedRaw, Math.floor(prevMp / 0.5));
      const expectedMpDrain = Math.ceil(expectedShieldAbs * 0.5);
      const expectedHpDmg = Math.max(0, expectedRaw - expectedShieldAbs);

      const strike = stepRes.state.tribulation!.strikes[i];
      expect(strike.strikeIndex).toBe(i + 1);
      expect(strike.multiplier).toBe(DUJIE_ATTACK_LIST[i]);
      expect(strike.rawDamage).toBe(expectedRaw);
      expect(strike.shieldAbsorbed).toBe(expectedShieldAbs);
      expect(strike.hpDamage).toBe(expectedHpDmg);
      expect(strike.remainingMp).toBe(Math.max(0, prevMp - expectedMpDrain));
      expect(strike.remainingHp).toBe(Math.max(0, prevHp - expectedHpDmg));
      expect(strike.survived).toBe(true);

      expect(
        stepRes.events.some((e) => e.type === 'SFX' && e.cue === `SFX_Thunder_fb_${i + 1}`),
      ).toBe(true);

      cur = stepRes.state;
    }

    expect(cur.tribulation?.status).toBe('passed');
    expect(cur.tribulation?.active).toBe(false);
    expect(cur.cultivation.ti.level).toBe(15);
  });

  it('fails Độ Kiếp when naked Lv 14 HP+MP shield is exhausted before strike 9', () => {
    const t0 = 9_000_000;
    const naked = createInitialGameState('Thất Kiếp', 'male', 'ti', t0);
    naked.cultivation.ti.level = 14;
    naked.cultivation.ti.subLayer = 3;
    naked.cultivation.ti.exp = getSubLayerExpRequired(14, 3);

    const started = startTribulation(naked, 'ti', t0);
    const failed = resolveTribulation(started.state, t0 + 5000);

    expect(failed.ok).toBe(false);
    expect(failed.state.tribulation?.status).toBe('failed');
    expect(failed.state.tribulation?.active).toBe(false);
    expect(failed.state.combat.playerHp).toBe(0);
    expect(failed.state.cultivation.ti.level).toBe(14);
    expect(failed.state.cultivation.ti.failStreak).toBe(1);
    expect(failed.state.cultivation.ti.punishUntil).toBeGreaterThan(t0);
    expect(
      failed.events.some((e) => e.type === 'PROGRESSION' && e.kind === 'tribulation_fail'),
    ).toBe(true);
    expect(failed.events.some((e) => e.type === 'SFX' && e.cue === 'SFX_tupofail_fb')).toBe(true);
  });
});
