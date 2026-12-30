import { describe, expect, it } from 'vitest';
import {
  CALC_CONSTANTS,
  DUJIE_ATTACK_LIST,
  REALM_STAGES,
  STD_BASE_LEVEL_ATTRIBS,
  STD_LEVEL_CALC,
  STD_SUB_LEVEL_CALC,
  getSubLayerExpRequired,
  getSubLayerNeedDrugPower,
} from '../../src/data/realms';
import {
  calcBreakthroughChance,
  calcCritRatePct,
  calcCultivationExpPerSec,
  calcDujieBaseDamage,
  calcDujieStrikeDamage,
  calcHitRatePct,
  computeBaseRealmStats,
  computeCombatCapacity,
  computeDerivedStats,
  resolveCombatHit,
  rollYunqiMultiplier,
} from '../../src/engine/formulas';
import { createInitialGameState } from '../../src/engine/save';

// Reference rows from REA_INVENTORY.md §2.2 (all 35 Mortal World levels)
const EXPECTED_LEVEL_ROWS: Array<{
  lv: number;
  hp: number;
  mp: number;
  hlm: number;
  expReq: number;
  expEff: number;
  atk: number;
  def: number;
  hit: number;
  crit: number;
  capCoef: number | null;
  subNum: number;
}> = [
  { lv: 1, hp: 100, mp: 33, hlm: 33, expReq: 2, expEff: 17, atk: 11, def: 2, hit: 10, crit: 20, capCoef: null, subNum: 0 },
  { lv: 2, hp: 167, mp: 56, hlm: 56, expReq: 13, expEff: 20, atk: 19, def: 4, hit: 20, crit: 40, capCoef: null, subNum: 0 },
  { lv: 3, hp: 184, mp: 61, hlm: 61, expReq: 73, expEff: 23, atk: 25, def: 5, hit: 40, crit: 80, capCoef: null, subNum: 0 },
  { lv: 4, hp: 276, mp: 92, hlm: 92, expReq: 176, expEff: 27, atk: 33, def: 7, hit: 60, crit: 120, capCoef: null, subNum: 0 },
  { lv: 5, hp: 496, mp: 165, hlm: 184, expReq: 500, expEff: 30, atk: 47, def: 9, hit: 80, crit: 160, capCoef: null, subNum: 0 },
  { lv: 6, hp: 744, mp: 248, hlm: 386, expReq: 1000, expEff: 33, atk: 61, def: 12, hit: 100, crit: 200, capCoef: null, subNum: 0 },
  { lv: 7, hp: 1190, mp: 397, hlm: 773, expReq: 1600, expEff: 37, atk: 81, def: 16, hit: 140, crit: 280, capCoef: null, subNum: 0 },
  { lv: 8, hp: 2024, mp: 675, hlm: 1545, expReq: 2500, expEff: 40, atk: 114, def: 23, hit: 180, crit: 360, capCoef: null, subNum: 0 },
  { lv: 9, hp: 3643, mp: 1214, hlm: 2483, expReq: 3000, expEff: 43, atk: 171, def: 34, hit: 220, crit: 440, capCoef: null, subNum: 0 },
  { lv: 10, hp: 6921, mp: 2307, hlm: 3617, expReq: 3500, expEff: 47, atk: 278, def: 56, hit: 260, crit: 520, capCoef: null, subNum: 0 },
  { lv: 11, hp: 15226, mp: 5075, hlm: 5075, expReq: 4500, expEff: 50, atk: 531, def: 106, hit: 300, crit: 600, capCoef: null, subNum: 0 },
  { lv: 12, hp: 42632, mp: 14211, hlm: 14211, expReq: 28000, expEff: 67, atk: 1244, def: 249, hit: 375, crit: 750, capCoef: 66080, subNum: 2 },
  { lv: 13, hp: 66080, mp: 22027, hlm: 27000, expReq: 59500, expEff: 83, atk: 1717, def: 343, hit: 450, crit: 900, capCoef: 66080, subNum: 3 },
  { lv: 14, hp: 118944, mp: 39648, hlm: 55841, expReq: 201000, expEff: 100, atk: 2773, def: 555, hit: 540, crit: 1080, capCoef: 66080, subNum: 4 },
  { lv: 15, hp: 356833, mp: 118944, hlm: 150320, expReq: 219100, expEff: 125, atk: 7434, def: 1487, hit: 680, crit: 1360, capCoef: 553092, subNum: 4 },
  { lv: 16, hp: 553092, mp: 184364, hlm: 237150, expReq: 465000, expEff: 150, atk: 11400, def: 2127, hit: 810, crit: 1620, capCoef: 553092, subNum: 5 },
  { lv: 17, hp: 995565, mp: 331855, hlm: 439455, expReq: 1569300, expEff: 175, atk: 17778, def: 3556, hit: 972, crit: 1944, capCoef: 553092, subNum: 6 },
  { lv: 18, hp: 2986695, mp: 995565, hlm: 1227139, expReq: 1818600, expEff: 208, atk: 49778, def: 9956, hit: 1215, crit: 2430, capCoef: 4629377, subNum: 6 },
  { lv: 19, hp: 4629377, mp: 1543126, hlm: 1942857, expReq: 3858900, expEff: 242, atk: 72334, def: 14467, hit: 1458, crit: 2916, capCoef: 4629377, subNum: 7 },
  { lv: 20, hp: 8332878, mp: 2777626, hlm: 3572857, expReq: 11070200, expEff: 275, atk: 122542, def: 24508, hit: 1750, crit: 3500, capCoef: 4629377, subNum: 8 },
  { lv: 21, hp: 22498770, mp: 7499590, hlm: 9255209, expReq: 12326300, expEff: 317, atk: 312483, def: 62497, hit: 2188, crit: 4376, capCoef: 34873094, subNum: 8 },
  { lv: 22, hp: 34873094, mp: 11624365, hlm: 14265505, expReq: 26155400, expEff: 358, atk: 458857, def: 91771, hit: 2625, crit: 5250, capCoef: 34873094, subNum: 9 },
  { lv: 23, hp: 62771570, mp: 20923857, hlm: 25572691, expReq: 61792200, expEff: 400, atk: 784645, def: 156929, hit: 3150, crit: 6300, capCoef: 34873094, subNum: 15 },
  { lv: 24, hp: 150651767, mp: 50217256, hlm: 56623717, expReq: 68014736, expEff: 500, atk: 1793473, def: 358695, hit: 3938, crit: 7876, capCoef: 225224392, subNum: 20 },
  { lv: 25, hp: 225224392, mp: 75074797, hlm: 83023927, expReq: 142093920, expEff: 650, atk: 2559368, def: 511874, hit: 4725, crit: 9450, capCoef: 225224392, subNum: 20 },
  { lv: 26, hp: 387385954, mp: 129128651, hlm: 141199338, expReq: 307715027, expEff: 800, atk: 4210717, def: 842143, hit: 5670, crit: 11340, capCoef: 225224392, subNum: 20 },
  { lv: 27, hp: 852249099, mp: 284083033, hlm: 305755354, expReq: 186813569, expEff: 850, atk: 8877676, def: 1775535, hit: 7088, crit: 14176, capCoef: 639192645, subNum: 20 },
  { lv: 28, hp: 1274112402, mp: 424704134, hlm: 378679754, expReq: 263951236, expEff: 900, atk: 10653211, def: 2130642, hit: 8505, crit: 17010, capCoef: 639192645, subNum: 20 },
  { lv: 29, hp: 2089544340, mp: 696514780, hlm: 487969921, expReq: 304450551, expEff: 950, atk: 13316513, def: 2663303, hit: 10206, crit: 20412, capCoef: 639192645, subNum: 20 },
  { lv: 30, hp: 4596997548, mp: 1532332516, hlm: 907984440, expReq: 469855611, expEff: 1300, atk: 24364288, def: 4872858, hit: 12758, crit: 25516, capCoef: 1644589410, subNum: 20 },
  { lv: 31, hp: 6872511334, mp: 2290837111, hlm: 1130386554, expReq: 690774727, expEff: 1600, atk: 29367668, def: 5873534, hit: 15309, crit: 30618, capCoef: 1644589410, subNum: 20 },
  { lv: 32, hp: 10721117681, mp: 3573705894, hlm: 1521814558, expReq: 915460544, expEff: 1800, atk: 38279236, def: 7655847, hit: 18371, crit: 36742, capCoef: 1644589410, subNum: 20 },
  { lv: 33, hp: 8436743670, mp: 2812247890, hlm: 2866019661, expReq: 1119067845, expEff: 2000, atk: 70306362, def: 14061272, hit: 22964, crit: 45928, capCoef: 3618096702, subNum: 20 },
  { lv: 34, hp: 10545929587, mp: 3515309862, hlm: 3576512023, expReq: 1430384211, expEff: 2200, atk: 85047989, def: 17009598, hit: 27557, crit: 55114, capCoef: 3618096702, subNum: 20 },
  { lv: 35, hp: 13709708464, mp: 4569902821, hlm: 4643878817, expReq: 1795072703, expEff: 2400, atk: 107107272, def: 21421454, hit: 33068, crit: 66136, capCoef: 3618096702, subNum: 20 },
];

describe('REA Parity: 35-Level Realms, Sub-Layers & Leijie Power', () => {
  it.each(EXPECTED_LEVEL_ROWS)(
    'matches std_level_calc and std_base_level_attribs for Lv $lv',
    (row) => {
      const slc = STD_LEVEL_CALC[row.lv];
      const sba = STD_BASE_LEVEL_ATTRIBS[row.lv];
      expect(slc).toBeDefined();
      expect(sba).toBeDefined();

      expect(slc.hp).toBe(row.hp);
      expect(slc.mp).toBe(row.mp);
      expect(slc.expReq).toBe(row.expReq);
      expect(slc.expEff).toBe(row.expEff);
      expect(slc.capacityCoef).toBe(row.capCoef);
      expect(slc.subLevelNum).toBe(row.subNum);

      expect(sba.hlm).toBe(row.hlm);
      expect(sba.atk).toBe(row.atk);
      expect(sba.def).toBe(row.def);
      expect(sba.hit).toBe(row.hit);
      expect(sba.crit).toBe(row.crit);
    },
  );

  it('matches all 10 Mortal World realm stages and leijie_power values', () => {
    const expectedLeijie = [0.033, 0.033, 0.033, 0.036, 0.041, 0.049, 0.058, 0.077, 0.095, 0.109];
    expect(REALM_STAGES).toHaveLength(10);
    REALM_STAGES.forEach((stage, i) => {
      expect(stage.stage).toBe(i + 1);
      expect(stage.leijiePower).toBe(expectedLeijie[i]);
    });
    expect(REALM_STAGES[0].nameTi).toBe('Phàm Nhân');
    expect(REALM_STAGES[1].nameTi).toBe('Thông Mạch');
    expect(REALM_STAGES[1].nameFa).toBe('Thông Khí');
    expect(REALM_STAGES[9].nameTi).toBe('Niết Bàn');
    expect(REALM_STAGES[9].nameFa).toBe('Độ Kiếp');
  });

  it('matches std_sub_level_calc arrays for Lv 12..23 and closed-form curves for Lv 24..35', () => {
    expect(STD_SUB_LEVEL_CALC[12].expPercent).toEqual([0, 0.442, 1]);
    expect(STD_SUB_LEVEL_CALC[12].needDrugPower).toEqual([1, 0, 0]);
    expect(STD_SUB_LEVEL_CALC[13].needDrugPower).toEqual([1, 0, 0, 1500]);
    expect(STD_SUB_LEVEL_CALC[15].expPercent).toEqual([0, 0.18, 0.406, 0.68, 1]);
    expect(STD_SUB_LEVEL_CALC[15].needDrugPower).toEqual([1, 0, 0, 7600, 8550]);
    expect(STD_SUB_LEVEL_CALC[23].subLevelNum).toBe(15);
    expect(STD_SUB_LEVEL_CALC[23].needDrugPower[15]).toBe(236600);

    const expectedLv24ExpPct = [
      0, 0.015, 0.034, 0.056, 0.083, 0.113, 0.148, 0.186, 0.228, 0.274, 0.324, 0.377, 0.433, 0.493, 0.555, 0.621, 0.691,
      0.763, 0.839, 0.918, 1,
    ];
    for (let lv = 24; lv <= 35; lv++) {
      const curve = STD_SUB_LEVEL_CALC[lv];
      expect(curve.subLevelNum).toBe(20);
      expect(curve.expPercent).toEqual(expectedLv24ExpPct);
      for (let i = 0; i <= 20; i++) {
        const expectedPower = i === 0 ? 1 : i <= 2 ? 0 : (i + 5) * (45500 + 9100 * (lv - 24));
        expect(getSubLayerNeedDrugPower(lv, i)).toBe(expectedPower);
      }
    }

    expect(getSubLayerNeedDrugPower(24, 3)).toBe(364000);
    expect(getSubLayerNeedDrugPower(24, 20)).toBe(1137500);
    expect(getSubLayerNeedDrugPower(25, 3)).toBe(436800);
    expect(getSubLayerNeedDrugPower(25, 20)).toBe(1365000);
    expect(getSubLayerNeedDrugPower(35, 3)).toBe(1164800);
    expect(getSubLayerNeedDrugPower(35, 20)).toBe(3640000);

    // Sum of sub-layer exp requirements roughly equals total level expReq
    const lv15Sum = [0, 1, 2, 3].reduce((acc, sub) => acc + getSubLayerExpRequired(15, sub), 0);
    expect(Math.abs(lv15Sum - STD_LEVEL_CALC[15].expReq)).toBeLessThanOrEqual(4);
  });
});

describe('3-Tier Combat Capacity Formula Checkpoints', () => {
  it.each([
    { label: 'Lv 1 single', dual: false, ti: 1, fa: 1, expectedTotal: 469 },
    { label: 'Lv 12 single', dual: false, ti: 12, fa: 12, expectedTotal: 68_807 },
    { label: 'Lv 15 dual', dual: true, ti: 15, fa: 15, expectedTotal: 857_757, expHp: 507_153, expMp: 269_264 },
    { label: 'Lv 18 dual', dual: true, ti: 18, fa: 18, expectedTotal: 6_363_224, expHp: 4_213_834, expMp: 2_222_704 },
    { label: 'Lv 21 dual', dual: true, ti: 21, fa: 21, expectedTotal: 45_655_507, expHp: 31_753_979, expMp: 16_754_799 },
    { label: 'Lv 35 dual', dual: true, ti: 35, fa: 35, expectedTotal: 26_410_250_127, expHp: 18_353_587_281, expMp: 9_213_781_638 },
  ])('matches exact integer checkpoint for $label', ({ dual, ti, fa, expectedTotal, expHp, expMp }) => {
    const base = computeBaseRealmStats('ti', dual, ti, fa);
    if (expHp !== undefined) expect(base.hp_max).toBe(expHp);
    if (expMp !== undefined) expect(base.mp_max).toBe(expMp);

    const maxLv = dual ? Math.max(ti, fa) : ti;
    const cap = computeCombatCapacity(base, maxLv);
    expect(cap.percentCapacity).toBe(0);
    expect(cap.totalCapacity).toBe(expectedTotal);
  });

  it('computes special_percent tier and attribute conversions in computeDerivedStats', () => {
    const state = createInitialGameState('Kiểm Thử', 'male', 'ti', 1_000_000);
    state.cultivation.bonusPhysique = 10;
    state.cultivation.bonusPsyche = 5;
    state.cultivation.bonusAgility = 4;
    state.skills.innerSkills = { 1008: 1 }; // +12% all_base_bonus_addition

    const derived = computeDerivedStats(state, 1_000_000);
    // Base Lv 1 ti: hp_attack=11 + 10*4 = 51; sectLevel 1 (+2%) + inner 1008 (+12%) => *1.14 = floor(58.14) = 58
    expect(derived.hp_attack).toBe(58);
    expect(derived.mp_attack).toBe(Math.floor((0 + 5 * 4) * 1.14));
    expect(derived.hp_hitrate).toBe(10 + 4 * 3);
    expect(derived.power_breakdown.percentCapacity).toBeGreaterThan(0);
  });
});

describe('Combat Hit, Crit & Damage Resolution', () => {
  it('computes hitRatePct (85.7% when equal, clamped [25, 99])', () => {
    expect(calcHitRatePct(100, 100)).toBe(85.7);
    expect(calcHitRatePct(5000, 5000)).toBe(85.7);
    expect(calcHitRatePct(1, 10000)).toBe(25);
    expect(calcHitRatePct(100000, 1)).toBe(99);
  });

  it('computes critRatePct (5.7% when equal, clamped [1, 50])', () => {
    expect(calcCritRatePct(100, 100)).toBe(5.7);
    expect(calcCritRatePct(5000, 5000)).toBe(5.7);
    expect(calcCritRatePct(0, 10000)).toBe(1);
    expect(calcCritRatePct(100000, 1)).toBe(50);
  });

  it('enforces 0.5 min damage floor, [0.95, 1.05] variance, 1.5x crit, and 0.5 MP shield absorption', () => {
    // High defense triggers 0.5 * atk * mult floor; sweep seeds for both non-crit and crit hits
    let sawNonCrit = false;
    let sawCrit = false;
    let seed = 100;

    for (let i = 0; i < 400; i++) {
      const res = resolveCombatHit({
        atk: 1000,
        def: 999999,
        atkHit: 100000,
        defDodge: 1,
        atkCrit: 5000,
        defCritRes: 100,
        skillMult: 1.0,
        targetShield: 50,
        targetMp: 100,
        useMpShield: true,
        seed,
      });
      seed = res.nextSeed;
      if (!res.isHit) continue;
      if (!res.isCrit) {
        sawNonCrit = true;
        // Min floor: 500 * [0.95, 1.05] => [475, 525]
        expect(res.amount).toBeGreaterThanOrEqual(475);
        expect(res.amount).toBeLessThanOrEqual(525);
        // Shield: 50 buff + floor(100/0.5)=200 MP => 250 absorbed
        expect(res.buffShieldAbsorbed).toBe(50);
        expect(res.mpAbsorbed).toBe(200);
        expect(res.mpDrained).toBe(100);
        expect(res.hpDamage).toBe(res.amount - 250);
      } else {
        sawCrit = true;
        // 1.5x crit on 500 * [0.95, 1.05] => [712, 787]
        expect(res.amount).toBeGreaterThanOrEqual(712);
        expect(res.amount).toBeLessThanOrEqual(788);
      }
      if (sawNonCrit && sawCrit) break;
    }

    expect(sawNonCrit).toBe(true);
    expect(sawCrit).toBe(true);
  });
});

describe('Cultivation Exp Speed & Yunqi Crit Distribution', () => {
  it('computes calcCultivationExpPerSec and halves during punishment', () => {
    // Lv 1: expEff = 17, houseEnergy = 130, absorbPct = 100, taoConst = 1
    // floor((100/100) * 130 * 1 * (17/1000) * 1) = floor(2.21) = 2
    expect(calcCultivationExpPerSec(1, 130, 100, 0, false)).toBe(2);
    // Punished: floor(2.21 * 0.5) = 1
    expect(calcCultivationExpPerSec(1, 130, 100, 0, true)).toBe(1);

    // Lv 15: expEff = 125, houseEnergy = 400, bonusPct = 50 (absorbRate=1.5)
    // raw = 400 * 1.5 * 0.125 = 75
    expect(calcCultivationExpPerSec(15, 400, 100, 50, false)).toBe(75);
    expect(calcCultivationExpPerSec(15, 400, 100, 50, true)).toBe(37);
  });

  it('rolls Yunqi multipliers {1, 2, 5, 10} matching weighted distribution (60/30/8/2%, EV ~1.8)', () => {
    const counts: Record<number, number> = { 1: 0, 2: 0, 5: 0, 10: 0 };
    let seed = 123456;
    const N = 5000;
    let sum = 0;

    for (let i = 0; i < N; i++) {
      const r = rollYunqiMultiplier(seed);
      seed = r.nextSeed;
      expect([1, 2, 5, 10]).toContain(r.multiplier);
      counts[r.multiplier]++;
      sum += r.multiplier;
    }

    expect(counts[1] / N).toBeGreaterThan(0.55);
    expect(counts[1] / N).toBeLessThan(0.65);
    expect(counts[2] / N).toBeGreaterThan(0.25);
    expect(counts[2] / N).toBeLessThan(0.35);
    expect(counts[5] / N).toBeGreaterThan(0.05);
    expect(counts[5] / N).toBeLessThan(0.11);
    expect(counts[10] / N).toBeGreaterThan(0.005);
    expect(counts[10] / N).toBeLessThan(0.035);
    expect(sum / N).toBeGreaterThan(1.65);
    expect(sum / N).toBeLessThan(1.95);
  });

  it('calculates dujie base & strike damage and breakthrough chance accurately', () => {
    // Lv 14 ti -> stage 4 (leijiePower = 0.036): (118944 + 55841) * 0.036 = 6292.26
    const base = calcDujieBaseDamage('ti', 14, 4);
    expect(base).toBeCloseTo((118944 + 55841) * 0.036, 4);
    DUJIE_ATTACK_LIST.forEach((mult, idx) => {
      expect(calcDujieStrikeDamage(base, idx)).toBe(Math.floor(base * mult));
    });

    const c = calcBreakthroughChance('ti', 12, 0, 2);
    expect(c.baseRate).toBe(55);
    expect(c.addRate).toBe(20);
    expect(c.chancePct).toBe(95);
    const capped = calcBreakthroughChance('ti', 12, 0, 5);
    expect(capped.chancePct).toBe(100);
    const pity = calcBreakthroughChance('ti', 12, CALC_CONSTANTS ? 2 : 2, 0);
    expect(pity.isPityGuaranteed).toBe(true);
    expect(pity.chancePct).toBe(100);
  });
});
