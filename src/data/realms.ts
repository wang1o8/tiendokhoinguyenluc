import type { CultivationPath, QualityTier } from '../types/game';

export interface RealmStageDef {
  stage: number;
  minLevel: number;
  maxLevel: number;
  nameTi: string;
  nameFa: string;
  baseRates: number[];
  addRates: number[];
  maxRates: number[];
  punishTimes: number[];
  pillIdTi: number | null;
  pillIdFa: number | null;
  pityCaps: number[];
  leijiePower: number;
}

export interface StdLevelCalcRow {
  level: number;
  hp: number;
  mp: number;
  expReq: number;
  expEff: number;
  capacityCoef: number | null;
  subLevelNum: number;
  skillMaxLevel: number;
}

export interface StdBaseLevelAttribRow {
  level: number;
  hlm: number; // hp_level_mp = mp_level_hp
  atk: number;
  def: number;
  hit: number;
  crit: number;
}

export interface SubLevelCurve {
  subLevelNum: number;
  expPercent: number[];
  needDrugPower: number[];
}

export const REALM_STAGES: RealmStageDef[] = [
  {
    stage: 1,
    minLevel: 1,
    maxLevel: 1,
    nameTi: 'Phàm Nhân',
    nameFa: 'Phàm Nhân',
    baseRates: [100],
    addRates: [1],
    maxRates: [100],
    punishTimes: [0],
    pillIdTi: null,
    pillIdFa: null,
    pityCaps: [1],
    leijiePower: 0.033,
  },
  {
    stage: 2,
    minLevel: 2,
    maxLevel: 11,
    nameTi: 'Thông Mạch',
    nameFa: 'Thông Khí',
    baseRates: [100, 100, 100, 100, 100, 100, 100, 100, 100, 65],
    addRates: [0, 0, 0, 0, 0, 0, 25, 25, 25, 20],
    maxRates: [100, 100, 100, 100, 100, 100, 100, 100, 100, 90],
    punishTimes: [0, 0, 0, 0, 0, 0, 10, 30, 60, 90],
    pillIdTi: 63251,
    pillIdFa: 63201,
    pityCaps: [1, 1, 1, 1, 1, 1, 1, 1, 1, 2],
    leijiePower: 0.033,
  },
  {
    stage: 3,
    minLevel: 12,
    maxLevel: 14,
    nameTi: 'Đoàn Cốt',
    nameFa: 'Trúc Cơ',
    baseRates: [55, 45, 35],
    addRates: [20, 20, 15],
    maxRates: [100, 95, 80],
    punishTimes: [133, 667, 2667],
    pillIdTi: 63252,
    pillIdFa: 63202,
    pityCaps: [2, 2, 3],
    leijiePower: 0.033,
  },
  {
    stage: 4,
    minLevel: 15,
    maxLevel: 17,
    nameTi: 'Luyện Phủ',
    nameFa: 'Kết Đan',
    baseRates: [35, 25, 15],
    addRates: [15, 15, 10],
    maxRates: [100, 95, 80],
    punishTimes: [8000, 16000, 32000],
    pillIdTi: 63253,
    pillIdFa: 63203,
    pityCaps: [2, 3, 3],
    leijiePower: 0.036,
  },
  {
    stage: 5,
    minLevel: 18,
    maxLevel: 20,
    nameTi: 'Nguyên Võ',
    nameFa: 'Nguyên Anh',
    baseRates: [25, 15, 5],
    addRates: [10, 10, 8],
    maxRates: [90, 85, 70],
    punishTimes: [40000, 56000, 90667],
    pillIdTi: 63254,
    pillIdFa: 63204,
    pityCaps: [3, 3, 4],
    leijiePower: 0.041,
  },
  {
    stage: 6,
    minLevel: 21,
    maxLevel: 23,
    nameTi: 'Thần Lực',
    nameFa: 'Hóa Thần',
    baseRates: [15, 5, 5],
    addRates: [8, 8, 5],
    maxRates: [80, 70, 60],
    punishTimes: [117333, 120000, 120000],
    pillIdTi: 63255,
    pillIdFa: 63205,
    pityCaps: [3, 4, 4],
    leijiePower: 0.049,
  },
  {
    stage: 7,
    minLevel: 24,
    maxLevel: 26,
    nameTi: 'Phá Hư',
    nameFa: 'Phản Hư',
    baseRates: [5, 5, 3],
    addRates: [5, 5, 3],
    maxRates: [70, 60, 40],
    punishTimes: [120000, 120000, 120000],
    pillIdTi: 63256,
    pillIdFa: 63206,
    pityCaps: [4, 4, 5],
    leijiePower: 0.058,
  },
  {
    stage: 8,
    minLevel: 27,
    maxLevel: 29,
    nameTi: 'Hỗn Nguyên',
    nameFa: 'Hợp Thể',
    baseRates: [5, 3, 1],
    addRates: [3, 3, 3],
    maxRates: [40, 30, 20],
    punishTimes: [120000, 120000, 120000],
    pillIdTi: 63257,
    pillIdFa: 63207,
    pityCaps: [4, 4, 5],
    leijiePower: 0.077,
  },
  {
    stage: 9,
    minLevel: 30,
    maxLevel: 32,
    nameTi: 'Đại Thành',
    nameFa: 'Đại Thừa',
    baseRates: [3, 1, 0],
    addRates: [3, 3, 1],
    maxRates: [30, 20, 10],
    punishTimes: [120000, 120000, 120000],
    pillIdTi: 63258,
    pillIdFa: 63208,
    pityCaps: [4, 4, 6],
    leijiePower: 0.095,
  },
  {
    stage: 10,
    minLevel: 33,
    maxLevel: 35,
    nameTi: 'Niết Bàn',
    nameFa: 'Độ Kiếp',
    baseRates: [1, 0, 0],
    addRates: [2, 2, 1],
    maxRates: [15, 10, 5],
    punishTimes: [120000, 120000, 120000],
    pillIdTi: 63259,
    pillIdFa: 63209,
    pityCaps: [4, 4, 7],
    leijiePower: 0.109,
  },
];

export const STD_LEVEL_CALC: Record<number, StdLevelCalcRow> = {
  1: { level: 1, hp: 100, mp: 33, expReq: 2, expEff: 17, capacityCoef: null, subLevelNum: 0, skillMaxLevel: 5 },
  2: { level: 2, hp: 167, mp: 56, expReq: 13, expEff: 20, capacityCoef: null, subLevelNum: 0, skillMaxLevel: 8 },
  3: { level: 3, hp: 184, mp: 61, expReq: 73, expEff: 23, capacityCoef: null, subLevelNum: 0, skillMaxLevel: 10 },
  4: { level: 4, hp: 276, mp: 92, expReq: 176, expEff: 27, capacityCoef: null, subLevelNum: 0, skillMaxLevel: 12 },
  5: { level: 5, hp: 496, mp: 165, expReq: 500, expEff: 30, capacityCoef: null, subLevelNum: 0, skillMaxLevel: 15 },
  6: { level: 6, hp: 744, mp: 248, expReq: 1000, expEff: 33, capacityCoef: null, subLevelNum: 0, skillMaxLevel: 18 },
  7: { level: 7, hp: 1190, mp: 397, expReq: 1600, expEff: 37, capacityCoef: null, subLevelNum: 0, skillMaxLevel: 20 },
  8: { level: 8, hp: 2024, mp: 675, expReq: 2500, expEff: 40, capacityCoef: null, subLevelNum: 0, skillMaxLevel: 23 },
  9: { level: 9, hp: 3643, mp: 1214, expReq: 3000, expEff: 43, capacityCoef: null, subLevelNum: 0, skillMaxLevel: 26 },
  10: { level: 10, hp: 6921, mp: 2307, expReq: 3500, expEff: 47, capacityCoef: null, subLevelNum: 0, skillMaxLevel: 30 },
  11: { level: 11, hp: 15226, mp: 5075, expReq: 4500, expEff: 50, capacityCoef: null, subLevelNum: 0, skillMaxLevel: 35 },
  12: { level: 12, hp: 42632, mp: 14211, expReq: 28000, expEff: 67, capacityCoef: 66080, subLevelNum: 2, skillMaxLevel: 40 },
  13: { level: 13, hp: 66080, mp: 22027, expReq: 59500, expEff: 83, capacityCoef: 66080, subLevelNum: 3, skillMaxLevel: 45 },
  14: { level: 14, hp: 118944, mp: 39648, expReq: 201000, expEff: 100, capacityCoef: 66080, subLevelNum: 4, skillMaxLevel: 50 },
  15: { level: 15, hp: 356833, mp: 118944, expReq: 219100, expEff: 125, capacityCoef: 553092, subLevelNum: 4, skillMaxLevel: 55 },
  16: { level: 16, hp: 553092, mp: 184364, expReq: 465000, expEff: 150, capacityCoef: 553092, subLevelNum: 5, skillMaxLevel: 60 },
  17: { level: 17, hp: 995565, mp: 331855, expReq: 1569300, expEff: 175, capacityCoef: 553092, subLevelNum: 6, skillMaxLevel: 65 },
  18: { level: 18, hp: 2986695, mp: 995565, expReq: 1818600, expEff: 208, capacityCoef: 4629377, subLevelNum: 6, skillMaxLevel: 70 },
  19: { level: 19, hp: 4629377, mp: 1543126, expReq: 3858900, expEff: 242, capacityCoef: 4629377, subLevelNum: 7, skillMaxLevel: 75 },
  20: { level: 20, hp: 8332878, mp: 2777626, expReq: 11070200, expEff: 275, capacityCoef: 4629377, subLevelNum: 8, skillMaxLevel: 80 },
  21: { level: 21, hp: 22498770, mp: 7499590, expReq: 12326300, expEff: 317, capacityCoef: 34873094, subLevelNum: 8, skillMaxLevel: 85 },
  22: { level: 22, hp: 34873094, mp: 11624365, expReq: 26155400, expEff: 358, capacityCoef: 34873094, subLevelNum: 9, skillMaxLevel: 90 },
  23: { level: 23, hp: 62771570, mp: 20923857, expReq: 61792200, expEff: 400, capacityCoef: 34873094, subLevelNum: 15, skillMaxLevel: 95 },
  24: { level: 24, hp: 150651767, mp: 50217256, expReq: 68014736, expEff: 500, capacityCoef: 225224392, subLevelNum: 20, skillMaxLevel: 100 },
  25: { level: 25, hp: 225224392, mp: 75074797, expReq: 142093920, expEff: 650, capacityCoef: 225224392, subLevelNum: 20, skillMaxLevel: 105 },
  26: { level: 26, hp: 387385954, mp: 129128651, expReq: 307715027, expEff: 800, capacityCoef: 225224392, subLevelNum: 20, skillMaxLevel: 110 },
  27: { level: 27, hp: 852249099, mp: 284083033, expReq: 186813569, expEff: 850, capacityCoef: 639192645, subLevelNum: 20, skillMaxLevel: 115 },
  28: { level: 28, hp: 1274112402, mp: 424704134, expReq: 263951236, expEff: 900, capacityCoef: 639192645, subLevelNum: 20, skillMaxLevel: 120 },
  29: { level: 29, hp: 2089544340, mp: 696514780, expReq: 304450551, expEff: 950, capacityCoef: 639192645, subLevelNum: 20, skillMaxLevel: 125 },
  30: { level: 30, hp: 4596997548, mp: 1532332516, expReq: 469855611, expEff: 1300, capacityCoef: 1644589410, subLevelNum: 20, skillMaxLevel: 130 },
  31: { level: 31, hp: 6872511334, mp: 2290837111, expReq: 690774727, expEff: 1600, capacityCoef: 1644589410, subLevelNum: 20, skillMaxLevel: 135 },
  32: { level: 32, hp: 10721117681, mp: 3573705894, expReq: 915460544, expEff: 1800, capacityCoef: 1644589410, subLevelNum: 20, skillMaxLevel: 140 },
  33: { level: 33, hp: 8436743670, mp: 2812247890, expReq: 1119067845, expEff: 2000, capacityCoef: 3618096702, subLevelNum: 20, skillMaxLevel: 145 },
  34: { level: 34, hp: 10545929587, mp: 3515309862, expReq: 1430384211, expEff: 2200, capacityCoef: 3618096702, subLevelNum: 20, skillMaxLevel: 150 },
  35: { level: 35, hp: 13709708464, mp: 4569902821, expReq: 1795072703, expEff: 2400, capacityCoef: 3618096702, subLevelNum: 20, skillMaxLevel: 160 },
};

export const STD_BASE_LEVEL_ATTRIBS: Record<number, StdBaseLevelAttribRow> = {
  1: { level: 1, hlm: 33, atk: 11, def: 2, hit: 10, crit: 20 },
  2: { level: 2, hlm: 56, atk: 19, def: 4, hit: 20, crit: 40 },
  3: { level: 3, hlm: 61, atk: 25, def: 5, hit: 40, crit: 80 },
  4: { level: 4, hlm: 92, atk: 33, def: 7, hit: 60, crit: 120 },
  5: { level: 5, hlm: 184, atk: 47, def: 9, hit: 80, crit: 160 },
  6: { level: 6, hlm: 386, atk: 61, def: 12, hit: 100, crit: 200 },
  7: { level: 7, hlm: 773, atk: 81, def: 16, hit: 140, crit: 280 },
  8: { level: 8, hlm: 1545, atk: 114, def: 23, hit: 180, crit: 360 },
  9: { level: 9, hlm: 2483, atk: 171, def: 34, hit: 220, crit: 440 },
  10: { level: 10, hlm: 3617, atk: 278, def: 56, hit: 260, crit: 520 },
  11: { level: 11, hlm: 5075, atk: 531, def: 106, hit: 300, crit: 600 },
  12: { level: 12, hlm: 14211, atk: 1244, def: 249, hit: 375, crit: 750 },
  13: { level: 13, hlm: 27000, atk: 1717, def: 343, hit: 450, crit: 900 },
  14: { level: 14, hlm: 55841, atk: 2773, def: 555, hit: 540, crit: 1080 },
  15: { level: 15, hlm: 150320, atk: 7434, def: 1487, hit: 680, crit: 1360 },
  16: { level: 16, hlm: 237150, atk: 11400, def: 2127, hit: 810, crit: 1620 },
  17: { level: 17, hlm: 439455, atk: 17778, def: 3556, hit: 972, crit: 1944 },
  18: { level: 18, hlm: 1227139, atk: 49778, def: 9956, hit: 1215, crit: 2430 },
  19: { level: 19, hlm: 1942857, atk: 72334, def: 14467, hit: 1458, crit: 2916 },
  20: { level: 20, hlm: 3572857, atk: 122542, def: 24508, hit: 1750, crit: 3500 },
  21: { level: 21, hlm: 9255209, atk: 312483, def: 62497, hit: 2188, crit: 4376 },
  22: { level: 22, hlm: 14265505, atk: 458857, def: 91771, hit: 2625, crit: 5250 },
  23: { level: 23, hlm: 25572691, atk: 784645, def: 156929, hit: 3150, crit: 6300 },
  24: { level: 24, hlm: 56623717, atk: 1793473, def: 358695, hit: 3938, crit: 7876 },
  25: { level: 25, hlm: 83023927, atk: 2559368, def: 511874, hit: 4725, crit: 9450 },
  26: { level: 26, hlm: 141199338, atk: 4210717, def: 842143, hit: 5670, crit: 11340 },
  27: { level: 27, hlm: 305755354, atk: 8877676, def: 1775535, hit: 7088, crit: 14176 },
  28: { level: 28, hlm: 378679754, atk: 10653211, def: 2130642, hit: 8505, crit: 17010 },
  29: { level: 29, hlm: 487969921, atk: 13316513, def: 2663303, hit: 10206, crit: 20412 },
  30: { level: 30, hlm: 907984440, atk: 24364288, def: 4872858, hit: 12758, crit: 25516 },
  31: { level: 31, hlm: 1130386554, atk: 29367668, def: 5873534, hit: 15309, crit: 30618 },
  32: { level: 32, hlm: 1521814558, atk: 38279236, def: 7655847, hit: 18371, crit: 36742 },
  33: { level: 33, hlm: 2866019661, atk: 70306362, def: 14061272, hit: 22964, crit: 45928 },
  34: { level: 34, hlm: 3576512023, atk: 85047989, def: 17009598, hit: 27557, crit: 55114 },
  35: { level: 35, hlm: 4643878817, atk: 107107272, def: 21421454, hit: 33068, crit: 66136 },
};

const LV24_35_EXP_PERCENT = [
  0, 0.015, 0.034, 0.056, 0.083, 0.113, 0.148, 0.186, 0.228, 0.274, 0.324, 0.377, 0.433, 0.493, 0.555, 0.621, 0.691,
  0.763, 0.839, 0.918, 1,
];

function buildLv24To35SubCurve(lv: number): SubLevelCurve {
  const needDrugPower: number[] = [];
  for (let i = 0; i <= 20; i++) {
    if (i === 0) needDrugPower.push(1);
    else if (i <= 2) needDrugPower.push(0);
    else needDrugPower.push((i + 5) * (45500 + 9100 * (lv - 24)));
  }
  return {
    subLevelNum: 20,
    expPercent: [...LV24_35_EXP_PERCENT],
    needDrugPower,
  };
}

export const STD_SUB_LEVEL_CALC: Record<number, SubLevelCurve> = {
  12: {
    subLevelNum: 2,
    expPercent: [0, 0.442, 1],
    needDrugPower: [1, 0, 0],
  },
  13: {
    subLevelNum: 3,
    expPercent: [0, 0.264, 0.598, 1],
    needDrugPower: [1, 0, 0, 1500],
  },
  14: {
    subLevelNum: 4,
    expPercent: [0, 0.18, 0.406, 0.68, 1],
    needDrugPower: [1, 0, 0, 2000, 2250],
  },
  15: {
    subLevelNum: 4,
    expPercent: [0, 0.18, 0.406, 0.68, 1],
    needDrugPower: [1, 0, 0, 7600, 8550],
  },
  16: {
    subLevelNum: 5,
    expPercent: [0, 0.131, 0.297, 0.497, 0.731, 1],
    needDrugPower: [1, 0, 0, 9120, 10260, 11400],
  },
  17: {
    subLevelNum: 6,
    expPercent: [0, 0.101, 0.228, 0.382, 0.561, 0.768, 1],
    needDrugPower: [1, 0, 0, 10640, 11970, 13300, 14630],
  },
  18: {
    subLevelNum: 6,
    expPercent: [0, 0.101, 0.228, 0.382, 0.561, 0.768, 1],
    needDrugPower: [1, 0, 0, 35840, 40320, 44800, 49280],
  },
  19: {
    subLevelNum: 7,
    expPercent: [0, 0.08, 0.181, 0.303, 0.446, 0.61, 0.794, 1],
    needDrugPower: [1, 0, 0, 40320, 45360, 50400, 55440, 60480],
  },
  20: {
    subLevelNum: 8,
    expPercent: [0, 0.065, 0.148, 0.247, 0.364, 0.497, 0.648, 0.815, 1],
    needDrugPower: [1, 0, 0, 44800, 50400, 56000, 61600, 67200, 72800],
  },
  21: {
    subLevelNum: 8,
    expPercent: [0, 0.065, 0.148, 0.247, 0.364, 0.497, 0.648, 0.815, 1],
    needDrugPower: [1, 0, 0, 80080, 90090, 100100, 110110, 120120, 130130],
  },
  22: {
    subLevelNum: 9,
    expPercent: [0, 0.054, 0.123, 0.206, 0.303, 0.414, 0.539, 0.678, 0.832, 1],
    needDrugPower: [1, 0, 0, 87360, 98280, 109200, 120120, 131040, 141960, 152880],
  },
  23: {
    subLevelNum: 15,
    expPercent: [0, 0.024, 0.054, 0.091, 0.133, 0.182, 0.238, 0.299, 0.367, 0.441, 0.521, 0.606, 0.697, 0.793, 0.894, 1],
    needDrugPower: [
      1, 0, 0, 94640, 106470, 118300, 130130, 141960, 153790, 165620, 177450, 189280, 201110, 212940, 224770, 236600,
    ],
  },
  24: buildLv24To35SubCurve(24),
  25: buildLv24To35SubCurve(25),
  26: buildLv24To35SubCurve(26),
  27: buildLv24To35SubCurve(27),
  28: buildLv24To35SubCurve(28),
  29: buildLv24To35SubCurve(29),
  30: buildLv24To35SubCurve(30),
  31: buildLv24To35SubCurve(31),
  32: buildLv24To35SubCurve(32),
  33: buildLv24To35SubCurve(33),
  34: buildLv24To35SubCurve(34),
  35: buildLv24To35SubCurve(35),
};

export const DUJIE_ATTACK_LIST = [1, 1.2, 1.5, 2, 3, 4, 5, 7, 10] as const;
export const DUJIE_ATTACK_DELAY_MS = [500, 500, 500, 600, 600, 600, 700, 700, 700] as const;
export const MAJOR_TRIBULATION_TARGET_LEVELS = [15, 18, 21, 24, 27, 30, 33] as const;

export const BASE_CAPACITY_WEIGHTS = {
  hp_max: 3000,
  mp_max: 3000,
  hp_attack: 280000,
  mp_attack: 280000,
  hp_defense: 600000,
  mp_defense: 600000,
} as const;

export const LEVEL_FIX_CAPACITY_WEIGHTS = {
  hp_hitrate: 0.15,
  mp_hitrate: 0.15,
  hp_dodge: 0.15,
  mp_dodge: 0.15,
  crit_chance: 0.05,
  crit_resistance: 0.05,
  crit_damage: 1,
  crit_defense: 1,
  recovery_hp: 6,
  recovery_mp: 4,
  endurance: 0.3,
} as const;

export const SPECIAL_PERCENT_WEIGHTS = {
  all_base_bonus_addition: 40,
  benyuan_skill_damage: 125,
  attack_xian_enhance: 110,
} as const;

export const CALC_CONSTANTS = {
  maxMortalLevel: 35,
  unlockOtherAshramLevel: 15,
  defaultHouseEnergy: 130,
  taoAgeSeconds: 15,
  taoConst: 1.0,
  yunqiCritWeights: [
    [600, 1],
    [300, 2],
    [80, 5],
    [20, 10],
  ] as ReadonlyArray<readonly [number, number]>,
  drugReducePunishRate: {
    white: 40,
    green: 55,
    blue: 70,
    purple: 85,
    orange: 100,
    red: 100,
  } as Record<QualityTier, number>,
  maxEquipFabaoNum: 6,
  fabaoSlotUnlockLevels: [1, 7, 13, 16, 19, 22] as const,
  maxEquipGubaoNum: 3,
  gubaoSlotUnlockLevels: [15, 18, 21] as const,
  shieldMpRatio: 0.5,
  manualOpCdSec: 0.8,
  drugCdSec: 20,
  attackRandomRange: [95, 105] as const,
  finalDamageFixRate: 0.5,
  maxOfflineSeconds: 86400,
  offlineExpPointNum: [5, 40] as const,
  templeOfflineCycleSec: 60,
} as const;

export function getStageForLevel(level: number): RealmStageDef {
  const clamped = Math.max(1, Math.min(35, Math.floor(level)));
  const found = REALM_STAGES.find((s) => clamped >= s.minLevel && clamped <= s.maxLevel);
  return found ?? REALM_STAGES[0];
}

export function getRealmBenchmark(level: number): number {
  const clamped = Math.max(1, Math.min(35, Math.floor(level)));
  const row = STD_LEVEL_CALC[clamped];
  return row?.capacityCoef ?? Math.max(500, clamped * 2500);
}

export function getSubLayerExpRequired(level: number, subLayer: number): number {
  const row = STD_LEVEL_CALC[Math.max(1, Math.min(35, level))];
  if (!row) return 2;
  const curve = STD_SUB_LEVEL_CALC[level];
  if (!curve || curve.subLevelNum <= 0) {
    return row.expReq;
  }
  const safeSub = Math.max(0, Math.min(curve.subLevelNum - 1, subLayer));
  const nextPct = curve.expPercent[safeSub + 1] ?? 1;
  const curPct = curve.expPercent[safeSub] ?? 0;
  return Math.max(1, Math.round(row.expReq * (nextPct - curPct)));
}

export function getSubLayerNeedDrugPower(level: number, subLayer: number): number {
  const curve = STD_SUB_LEVEL_CALC[level];
  if (!curve) return 0;
  return curve.needDrugPower[subLayer] ?? 0;
}

let realmNameTheme: ((stage: number) => string | null) | null = null;

/** Lets the story layer rename realm stages (e.g. Thong Mach -> Luyen Khi). */
export function setRealmNameTheme(fn: ((stage: number) => string | null) | null): void {
  realmNameTheme = fn;
}

export function getRealmDisplayName(path: CultivationPath, level: number, subLayer = 0): string {
  const clamped = Math.max(1, Math.min(35, Math.floor(level)));
  const stage = getStageForLevel(clamped);
  const baseName = realmNameTheme?.(stage.stage) ?? (path === 'ti' ? stage.nameTi : stage.nameFa);

  if (stage.stage === 1) {
    return baseName;
  }
  if (stage.stage === 2) {
    const tier = clamped - stage.minLevel + 1;
    return `${baseName} Tầng ${tier}`;
  }
  const offset = clamped - stage.minLevel;
  const phase = offset === 0 ? 'Sơ Kỳ' : offset === 1 ? 'Trung Kỳ' : 'Hậu Kỳ';
  const curve = STD_SUB_LEVEL_CALC[clamped];
  if (curve && curve.subLevelNum > 0 && subLayer > 0) {
    return `${baseName} ${phase} (${subLayer}/${curve.subLevelNum})`;
  }
  return `${baseName} ${phase}`;
}

export function isMajorTribulationBreakthrough(fromLevel: number): boolean {
  const nextLevel = fromLevel + 1;
  return (MAJOR_TRIBULATION_TARGET_LEVELS as readonly number[]).includes(nextLevel);
}
