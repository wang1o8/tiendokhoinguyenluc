import {
  BASE_CAPACITY_WEIGHTS,
  CALC_CONSTANTS,
  DUJIE_ATTACK_LIST,
  LEVEL_FIX_CAPACITY_WEIGHTS,
  SPECIAL_PERCENT_WEIGHTS,
  STD_BASE_LEVEL_ATTRIBS,
  STD_LEVEL_CALC,
  getRealmBenchmark,
  getStageForLevel,
} from '../data/realms';
import {
  ALCHEMY_RANKS,
  COMPOUND_ADD_DRUG_EXP,
  FORGE_CONSTANTS,
  FORGE_RANKS,
  SECT_LEVELS,
} from '../data/items';
import {
  GUBAO_CATALOG,
  INNER_SKILLS,
  PETS_CATALOG,
  SUIT_TU_TUONG_BONUSES,
  SUIT_TU_TUONG_ID,
} from '../data/skills';
import type {
  CombatPowerBreakdown,
  CraftQuality,
  CultivationPath,
  DerivedStats,
  GameState,
  InventoryItem,
  StatModifiers,
} from '../types/game';
import { nextRangeFloat, rollPercent, weightedPick } from './rng';

function addModifiers(target: Required<StatModifiers>, mod?: StatModifiers, scale = 1): void {
  if (!mod) return;
  const keys = Object.keys(mod) as Array<keyof StatModifiers>;
  for (const key of keys) {
    const val = mod[key];
    if (typeof val === 'number' && val !== 0) {
      target[key] += val * scale;
    }
  }
}

function emptyModifiers(): Required<StatModifiers> {
  return {
    hp_max: 0,
    mp_max: 0,
    hp_attack: 0,
    mp_attack: 0,
    hp_defense: 0,
    mp_defense: 0,
    hp_hitrate: 0,
    mp_hitrate: 0,
    hp_dodge: 0,
    mp_dodge: 0,
    crit_chance: 0,
    crit_resistance: 0,
    crit_damage: 0,
    crit_defense: 0,
    recovery_hp: 0,
    recovery_mp: 0,
    endurance: 0,
    pierce: 0,
    pierce_resistance: 0,
    physique: 0,
    psyche: 0,
    agility: 0,
    all_base_bonus_addition: 0,
    benyuan_skill_damage: 0,
    attack_xian_enhance: 0,
    exp_rate_pct: 0,
    hp_max_pct: 0,
    mp_max_pct: 0,
    hp_attack_pct: 0,
    mp_attack_pct: 0,
    defense_pct: 0,
    recovery_pct: 0,
  };
}

export function getEquippedItemsList(state: GameState): InventoryItem[] {
  const list: InventoryItem[] = [];
  if (state.equipped.weapon) list.push(state.equipped.weapon);
  if (state.equipped.armor) list.push(state.equipped.armor);
  if (state.equipped.accessory) list.push(state.equipped.accessory);
  for (const fb of state.equipped.fabao) {
    if (fb) list.push(fb);
  }
  return list;
}

export function calcCultivationExpPerSec(
  level: number,
  houseEnergy: number,
  absorbPct: number,
  expRateBonusPct: number,
  isPunished: boolean,
): number {
  const clampedLv = Math.max(1, Math.min(35, Math.floor(level)));
  const row = STD_LEVEL_CALC[clampedLv] ?? STD_LEVEL_CALC[1];
  const baseExpEff = row.expEff;
  const absorbRate = Math.max(0.1, 1 + expRateBonusPct / 100);
  const raw =
    (absorbPct / 100) *
    houseEnergy *
    absorbRate *
    (baseExpEff / 1000) *
    CALC_CONSTANTS.taoConst;
  const effective = isPunished ? raw * 0.5 : raw;
  return Math.max(0, Math.floor(effective));
}

export function rollYunqiMultiplier(seed: number): { multiplier: number; nextSeed: number } {
  const { value, nextSeed } = weightedPick(seed, CALC_CONSTANTS.yunqiCritWeights);
  return { multiplier: value, nextSeed };
}

export interface BreakthroughChanceInfo {
  chancePct: number;
  baseRate: number;
  addRate: number;
  maxRate: number;
  pityCap: number;
  punishSec: number;
  isPityGuaranteed: boolean;
  stage: number;
  pillId: number | null;
}

export function calcBreakthroughChance(
  path: CultivationPath,
  level: number,
  failStreak: number,
  pillsUsed: number,
): BreakthroughChanceInfo {
  const clampedLv = Math.max(1, Math.min(35, Math.floor(level)));
  const stage = getStageForLevel(clampedLv);
  const idx = Math.max(0, Math.min(stage.baseRates.length - 1, clampedLv - stage.minLevel));
  const baseRate = stage.baseRates[idx] ?? 0;
  const addRate = stage.addRates[idx] ?? 0;
  const maxRate = stage.maxRates[idx] ?? 100;
  const pityCap = stage.pityCaps[idx] ?? 1;
  const punishSec = stage.punishTimes[idx] ?? 0;
  const pillId = path === 'ti' ? stage.pillIdTi : stage.pillIdFa;

  const isPityGuaranteed = failStreak >= pityCap;
  const rawChance = Math.min(maxRate, baseRate + Math.max(0, pillsUsed) * addRate);
  const chancePct = isPityGuaranteed ? 100 : rawChance;

  return {
    chancePct,
    baseRate,
    addRate,
    maxRate,
    pityCap,
    punishSec,
    isPityGuaranteed,
    stage: stage.stage,
    pillId,
  };
}

export function calcDujieBaseDamage(
  path: CultivationPath,
  level: number,
  targetStage?: number,
): number {
  const clampedLv = Math.max(1, Math.min(35, Math.floor(level)));
  const slc = STD_LEVEL_CALC[clampedLv] ?? STD_LEVEL_CALC[1];
  const sba = STD_BASE_LEVEL_ATTRIBS[clampedLv] ?? STD_BASE_LEVEL_ATTRIBS[1];
  const pathMax = path === 'ti' ? slc.hp : slc.mp;
  const secMax = sba.hlm;
  const stageObj =
    targetStage !== undefined
      ? getStageForLevel(
          targetStage === 1
            ? 1
            : targetStage === 2
              ? 2
              : Math.min(35, 12 + (targetStage - 3) * 3),
        )
      : getStageForLevel(Math.min(35, clampedLv + 1));
  return (pathMax + secMax) * stageObj.leijiePower;
}

export function calcDujieStrikeDamage(baseDamage: number, strikeIndex: number): number {
  const mult = DUJIE_ATTACK_LIST[strikeIndex] ?? DUJIE_ATTACK_LIST[DUJIE_ATTACK_LIST.length - 1];
  return Math.max(1, Math.floor(baseDamage * mult));
}

export interface CapacityInputStats {
  hp_max: number;
  mp_max: number;
  hp_attack: number;
  mp_attack: number;
  hp_defense: number;
  mp_defense: number;
  hp_hitrate: number;
  mp_hitrate: number;
  hp_dodge: number;
  mp_dodge: number;
  crit_chance: number;
  crit_resistance: number;
  crit_damage: number;
  crit_defense: number;
  recovery_hp: number;
  recovery_mp: number;
  endurance: number;
  all_base_bonus_addition: number;
  benyuan_skill_damage: number;
  attack_xian_enhance: number;
}

export function computeCombatCapacity(
  stats: CapacityInputStats,
  maxLevel: number,
): {
  baseCapacity: number;
  levelFixCapacity: number;
  percentCapacity: number;
  totalCapacity: number;
} {
  const baseCapacity =
    (stats.hp_max * BASE_CAPACITY_WEIGHTS.hp_max +
      stats.mp_max * BASE_CAPACITY_WEIGHTS.mp_max +
      stats.hp_attack * BASE_CAPACITY_WEIGHTS.hp_attack +
      stats.mp_attack * BASE_CAPACITY_WEIGHTS.mp_attack +
      stats.hp_defense * BASE_CAPACITY_WEIGHTS.hp_defense +
      stats.mp_defense * BASE_CAPACITY_WEIGHTS.mp_defense) /
    10_000;

  const sumLevelFix =
    stats.hp_hitrate * LEVEL_FIX_CAPACITY_WEIGHTS.hp_hitrate +
    stats.mp_hitrate * LEVEL_FIX_CAPACITY_WEIGHTS.mp_hitrate +
    stats.hp_dodge * LEVEL_FIX_CAPACITY_WEIGHTS.hp_dodge +
    stats.mp_dodge * LEVEL_FIX_CAPACITY_WEIGHTS.mp_dodge +
    stats.crit_chance * LEVEL_FIX_CAPACITY_WEIGHTS.crit_chance +
    stats.crit_resistance * LEVEL_FIX_CAPACITY_WEIGHTS.crit_resistance +
    stats.crit_damage * LEVEL_FIX_CAPACITY_WEIGHTS.crit_damage +
    stats.crit_defense * LEVEL_FIX_CAPACITY_WEIGHTS.crit_defense +
    stats.recovery_hp * LEVEL_FIX_CAPACITY_WEIGHTS.recovery_hp +
    stats.recovery_mp * LEVEL_FIX_CAPACITY_WEIGHTS.recovery_mp +
    stats.endurance * LEVEL_FIX_CAPACITY_WEIGHTS.endurance;

  const benchmark = getRealmBenchmark(maxLevel);
  const levelFixCapacity = sumLevelFix * (benchmark / 10_000);

  const sumSpecialPercent =
    stats.all_base_bonus_addition * SPECIAL_PERCENT_WEIGHTS.all_base_bonus_addition * 0.1 +
    stats.benyuan_skill_damage * SPECIAL_PERCENT_WEIGHTS.benyuan_skill_damage * 0.1 +
    stats.attack_xian_enhance * SPECIAL_PERCENT_WEIGHTS.attack_xian_enhance * 0.1;

  const percentCapacity = Math.floor((baseCapacity * sumSpecialPercent) / 10_000);
  const totalCapacity = Math.floor(baseCapacity + levelFixCapacity + percentCapacity);

  return {
    baseCapacity,
    levelFixCapacity,
    percentCapacity,
    totalCapacity,
  };
}

export function computeBaseRealmStats(
  primaryPath: CultivationPath,
  dualPathUnlocked: boolean,
  tiLevel: number,
  faLevel: number,
): CapacityInputStats {
  const tiLv = Math.max(1, Math.min(35, Math.floor(tiLevel)));
  const faLv = Math.max(1, Math.min(35, Math.floor(faLevel)));
  const activeLv = primaryPath === 'ti' ? tiLv : faLv;
  const maxLv = dualPathUnlocked ? Math.max(tiLv, faLv) : activeLv;
  const sbaMax = STD_BASE_LEVEL_ATTRIBS[maxLv] ?? STD_BASE_LEVEL_ATTRIBS[1];

  if (!dualPathUnlocked) {
    const slc = STD_LEVEL_CALC[activeLv] ?? STD_LEVEL_CALC[1];
    const sba = STD_BASE_LEVEL_ATTRIBS[activeLv] ?? STD_BASE_LEVEL_ATTRIBS[1];
    return {
      hp_max: slc.hp,
      mp_max: slc.mp,
      hp_attack: primaryPath === 'ti' ? sba.atk : 0,
      mp_attack: primaryPath === 'fa' ? sba.atk : 0,
      hp_defense: primaryPath === 'ti' ? sba.def : 0,
      mp_defense: primaryPath === 'fa' ? sba.def : 0,
      hp_hitrate: sba.hit,
      mp_hitrate: sba.hit,
      hp_dodge: sba.hit,
      mp_dodge: sba.hit,
      crit_chance: sba.crit,
      crit_resistance: sba.crit,
      crit_damage: 0,
      crit_defense: 0,
      recovery_hp: 0,
      recovery_mp: 0,
      endurance: 0,
      all_base_bonus_addition: 0,
      benyuan_skill_damage: 0,
      attack_xian_enhance: 0,
    };
  }

  const slcTi = STD_LEVEL_CALC[tiLv] ?? STD_LEVEL_CALC[1];
  const slcFa = STD_LEVEL_CALC[faLv] ?? STD_LEVEL_CALC[1];
  const sbaTi = STD_BASE_LEVEL_ATTRIBS[tiLv] ?? STD_BASE_LEVEL_ATTRIBS[1];
  const sbaFa = STD_BASE_LEVEL_ATTRIBS[faLv] ?? STD_BASE_LEVEL_ATTRIBS[1];

  return {
    hp_max: slcTi.hp + sbaFa.hlm,
    mp_max: slcFa.mp + sbaTi.hlm,
    hp_attack: sbaTi.atk,
    mp_attack: sbaFa.atk,
    hp_defense: sbaTi.def,
    mp_defense: sbaFa.def,
    hp_hitrate: sbaMax.hit,
    mp_hitrate: sbaMax.hit,
    hp_dodge: sbaMax.hit,
    mp_dodge: sbaMax.hit,
    crit_chance: sbaMax.crit,
    crit_resistance: sbaMax.crit,
    crit_damage: 0,
    crit_defense: 0,
    recovery_hp: 0,
    recovery_mp: 0,
    endurance: 0,
    all_base_bonus_addition: 0,
    benyuan_skill_damage: 0,
    attack_xian_enhance: 0,
  };
}

function modifiersToCapacityContribution(mod: Required<StatModifiers>, maxLv: number): number {
  const synth: CapacityInputStats = {
    hp_max: mod.hp_max,
    mp_max: mod.mp_max,
    hp_attack: mod.hp_attack + mod.physique * 4,
    mp_attack: mod.mp_attack + mod.psyche * 4,
    hp_defense: mod.hp_defense + mod.physique * 2,
    mp_defense: mod.mp_defense + mod.psyche * 2,
    hp_hitrate: mod.hp_hitrate + mod.agility * 3,
    mp_hitrate: mod.mp_hitrate + mod.agility * 3,
    hp_dodge: mod.hp_dodge + mod.agility * 3,
    mp_dodge: mod.mp_dodge + mod.agility * 3,
    crit_chance: mod.crit_chance,
    crit_resistance: mod.crit_resistance,
    crit_damage: mod.crit_damage,
    crit_defense: mod.crit_defense,
    recovery_hp: mod.recovery_hp,
    recovery_mp: mod.recovery_mp,
    endurance: mod.endurance,
    all_base_bonus_addition: mod.all_base_bonus_addition,
    benyuan_skill_damage: mod.benyuan_skill_damage,
    attack_xian_enhance: mod.attack_xian_enhance,
  };
  return computeCombatCapacity(synth, maxLv).totalCapacity;
}

export function getTuTuongSuitCount(state: GameState): number {
  const suitRelicIds = GUBAO_CATALOG.filter((g) => g.suitId === SUIT_TU_TUONG_ID).map((g) => g.id);
  let ownedCount = 0;
  for (const id of suitRelicIds) {
    if ((state.relics.owned[id] ?? 0) > 0) {
      ownedCount++;
    }
  }
  return ownedCount;
}

export function computeDerivedStats(state: GameState, nowMs: number): DerivedStats {
  const { primaryPath, dualPathUnlocked, ti, fa, bonusPhysique, bonusPsyche, bonusAgility } = state.cultivation;
  const maxLv = dualPathUnlocked ? Math.max(ti.level, fa.level) : (primaryPath === 'ti' ? ti.level : fa.level);
  const realmBase = computeBaseRealmStats(primaryPath, dualPathUnlocked, ti.level, fa.level);
  const realmCap = computeCombatCapacity(realmBase, maxLv).totalCapacity;

  const equipMods = emptyModifiers();
  for (const item of getEquippedItemsList(state)) {
    const refineMult = 1 + (item.refineLevel ?? 0) * 0.08;
    addModifiers(equipMods, item.stats, refineMult);
  }

  const innerMods = emptyModifiers();
  for (const skill of INNER_SKILLS) {
    const lv = state.skills.innerSkills[skill.id] ?? 0;
    if (lv > 0) {
      addModifiers(innerMods, skill.perLevelStats, lv);
    }
  }

  const petMods = emptyModifiers();
  if (state.pets.activePetId !== null) {
    const owned = state.pets.owned[state.pets.activePetId];
    const def = PETS_CATALOG.find((p) => p.id === state.pets.activePetId);
    if (owned && def) {
      const starMult = 1 + Math.max(0, owned.star - 1) * 0.15;
      addModifiers(petMods, def.baseStats, starMult);
      if (owned.level > 1) {
        addModifiers(petMods, def.perLevelStats, (owned.level - 1) * starMult);
      }
    }
  }

  const relicMods = emptyModifiers();
  for (const relicId of state.relics.equipped) {
    if (relicId !== null) {
      const star = state.relics.owned[relicId] ?? 0;
      const def = GUBAO_CATALOG.find((g) => g.id === relicId);
      if (def && star > 0) {
        addModifiers(relicMods, def.baseStats, 1);
        if (star > 1) {
          addModifiers(relicMods, def.perStarStats, star - 1);
        }
      }
    }
  }
  const tuTuongCount = getTuTuongSuitCount(state);
  if (tuTuongCount >= 4) {
    addModifiers(relicMods, SUIT_TU_TUONG_BONUSES.fourPiece, 1);
  } else if (tuTuongCount >= 2) {
    addModifiers(relicMods, SUIT_TU_TUONG_BONUSES.twoPiece, 1);
  }

  const arcanumMods = emptyModifiers();
  arcanumMods.physique += bonusPhysique;
  arcanumMods.psyche += bonusPsyche;
  arcanumMods.agility += bonusAgility;

  const sectLevelDef = SECT_LEVELS.find((s) => s.level === state.sect.sectLevel) ?? SECT_LEVELS[0];
  const sectExpBonusPct = state.sect.sectLevel > 0 ? sectLevelDef.qiBonusPct : 0;
  const sectAtkBonusPct = state.sect.sectLevel > 0 ? sectLevelDef.attackBonusPct : 0;

  const totalMods = emptyModifiers();
  addModifiers(totalMods, equipMods);
  addModifiers(totalMods, innerMods);
  addModifiers(totalMods, petMods);
  addModifiers(totalMods, relicMods);
  addModifiers(totalMods, arcanumMods);

  const totalPhysique = totalMods.physique;
  const totalPsyche = totalMods.psyche;
  const totalAgility = totalMods.agility;

  const allBonusPct = totalMods.all_base_bonus_addition;
  const hpMult = 1 + (totalMods.hp_max_pct + allBonusPct) / 100;
  const mpMult = 1 + (totalMods.mp_max_pct + allBonusPct) / 100;
  const hpAtkMult = 1 + (totalMods.hp_attack_pct + sectAtkBonusPct + allBonusPct) / 100;
  const mpAtkMult = 1 + (totalMods.mp_attack_pct + sectAtkBonusPct + allBonusPct) / 100;
  const defMult = 1 + (totalMods.defense_pct + allBonusPct) / 100;

  const hp_max = Math.floor((realmBase.hp_max + totalMods.hp_max) * hpMult);
  const mp_max = Math.floor((realmBase.mp_max + totalMods.mp_max) * mpMult);
  const hp_attack = Math.floor((realmBase.hp_attack + totalMods.hp_attack + totalPhysique * 4) * hpAtkMult);
  const mp_attack = Math.floor((realmBase.mp_attack + totalMods.mp_attack + totalPsyche * 4) * mpAtkMult);
  const hp_defense = Math.floor((realmBase.hp_defense + totalMods.hp_defense + totalPhysique * 2) * defMult);
  const mp_defense = Math.floor((realmBase.mp_defense + totalMods.mp_defense + totalPsyche * 2) * defMult);

  const hp_hitrate = Math.floor(realmBase.hp_hitrate + totalMods.hp_hitrate + totalAgility * 3);
  const mp_hitrate = Math.floor(realmBase.mp_hitrate + totalMods.mp_hitrate + totalAgility * 3);
  const hp_dodge = Math.floor(realmBase.hp_dodge + totalMods.hp_dodge + totalAgility * 3);
  const mp_dodge = Math.floor(realmBase.mp_dodge + totalMods.mp_dodge + totalAgility * 3);
  const crit_chance = Math.floor(realmBase.crit_chance + totalMods.crit_chance);
  const crit_resistance = Math.floor(realmBase.crit_resistance + totalMods.crit_resistance);
  const crit_damage = Math.floor(totalMods.crit_damage);
  const crit_defense = Math.floor(totalMods.crit_defense);
  const recovery_hp = Math.floor(totalMods.recovery_hp * (1 + totalMods.recovery_pct / 100));
  const recovery_mp = Math.floor(totalMods.recovery_mp * (1 + totalMods.recovery_pct / 100));
  const endurance = Math.floor(totalMods.endurance);
  const pierce = Math.floor(totalMods.pierce);
  const pierce_resistance = Math.floor(totalMods.pierce_resistance);

  const capResult = computeCombatCapacity(
    {
      hp_max,
      mp_max,
      hp_attack,
      mp_attack,
      hp_defense,
      mp_defense,
      hp_hitrate,
      mp_hitrate,
      hp_dodge,
      mp_dodge,
      crit_chance,
      crit_resistance,
      crit_damage,
      crit_defense,
      recovery_hp,
      recovery_mp,
      endurance,
      all_base_bonus_addition: totalMods.all_base_bonus_addition,
      benyuan_skill_damage: totalMods.benyuan_skill_damage,
      attack_xian_enhance: totalMods.attack_xian_enhance,
    },
    maxLv,
  );

  const exp_rate_bonus_pct = totalMods.exp_rate_pct + sectExpBonusPct;
  const tiPunished = nowMs < ti.punishUntil;
  const faPunished = nowMs < fa.punishUntil;

  const ti_exp_per_sec = calcCultivationExpPerSec(
    ti.level,
    state.house.houseEnergy,
    state.house.absorbPct,
    exp_rate_bonus_pct,
    tiPunished,
  );
  const fa_exp_per_sec = dualPathUnlocked
    ? calcCultivationExpPerSec(
        fa.level,
        state.house.houseEnergy,
        state.house.absorbPct,
        exp_rate_bonus_pct,
        faPunished,
      )
    : primaryPath === 'fa'
      ? calcCultivationExpPerSec(
          fa.level,
          state.house.houseEnergy,
          state.house.absorbPct,
          exp_rate_bonus_pct,
          faPunished,
        )
      : 0;

  const power_breakdown: CombatPowerBreakdown = {
    baseCapacity: Math.floor(capResult.baseCapacity),
    levelFixCapacity: Math.floor(capResult.levelFixCapacity),
    percentCapacity: capResult.percentCapacity,
    totalCapacity: capResult.totalCapacity,
    bySource: {
      realm: realmCap,
      equipment: modifiersToCapacityContribution(equipMods, maxLv),
      innerSkill: modifiersToCapacityContribution(innerMods, maxLv),
      pet: modifiersToCapacityContribution(petMods, maxLv),
      relic: modifiersToCapacityContribution(relicMods, maxLv),
      arcanum: modifiersToCapacityContribution(arcanumMods, maxLv),
    },
  };

  return {
    hp_max,
    mp_max,
    hp_attack,
    mp_attack,
    hp_defense,
    mp_defense,
    hp_hitrate,
    mp_hitrate,
    hp_dodge,
    mp_dodge,
    crit_chance,
    crit_resistance,
    crit_damage,
    crit_defense,
    recovery_hp,
    recovery_mp,
    endurance,
    pierce,
    pierce_resistance,
    all_base_bonus_addition: totalMods.all_base_bonus_addition,
    exp_rate_bonus_pct,
    ti_exp_per_sec,
    fa_exp_per_sec,
    combat_capacity: capResult.totalCapacity,
    power_breakdown,
  };
}

export function calcHitRatePct(atkHit: number, defDodge: number): number {
  const denom = atkHit * 0.9 + defDodge * 0.15;
  if (denom <= 0) return 85.7;
  const raw = Math.round(((atkHit * 0.9) / denom) * 1000) / 10;
  return Math.max(25, Math.min(99, raw));
}

export function calcCritRatePct(atkCrit: number, defCritRes: number): number {
  const denom = defCritRes * 0.8 + atkCrit * 0.26;
  if (denom <= 0) return 5.7;
  const nonCrit = Math.round((defCritRes / denom) * 1000) / 10;
  const raw = Math.round((100 - nonCrit) * 10) / 10;
  return Math.max(1, Math.min(50, raw));
}

export interface CombatHitInput {
  atk: number;
  def: number;
  atkHit: number;
  defDodge: number;
  atkCrit: number;
  defCritRes: number;
  critDamagePct?: number;
  critDefensePct?: number;
  pierce?: number;
  pierceRes?: number;
  skillMult?: number;
  targetShield?: number;
  targetMp?: number;
  useMpShield?: boolean;
  seed: number;
}

export interface CombatHitResult {
  isHit: boolean;
  isDodge: boolean;
  isCrit: boolean;
  amount: number;
  shieldAbsorbed: number;
  buffShieldAbsorbed: number;
  mpAbsorbed: number;
  mpDrained: number;
  hpDamage: number;
  hitRatePct: number;
  critRatePct: number;
  nextSeed: number;
}

export function resolveCombatHit(input: CombatHitInput): CombatHitResult {
  const hitRatePct = calcHitRatePct(input.atkHit, input.defDodge);
  const critRatePct = calcCritRatePct(input.atkCrit, input.defCritRes);

  const hitRoll = rollPercent(input.seed, hitRatePct);
  let seed = hitRoll.nextSeed;

  if (!hitRoll.value) {
    return {
      isHit: false,
      isDodge: true,
      isCrit: false,
      amount: 0,
      shieldAbsorbed: 0,
      buffShieldAbsorbed: 0,
      mpAbsorbed: 0,
      mpDrained: 0,
      hpDamage: 0,
      hitRatePct,
      critRatePct,
      nextSeed: seed,
    };
  }

  const critRoll = rollPercent(seed, critRatePct);
  seed = critRoll.nextSeed;
  const isCrit = critRoll.value;

  const varianceRoll = nextRangeFloat(
    seed,
    CALC_CONSTANTS.attackRandomRange[0] / 100,
    CALC_CONSTANTS.attackRandomRange[1] / 100,
  );
  seed = varianceRoll.nextSeed;

  const skillMult = input.skillMult ?? 1.0;
  const pierce = input.pierce ?? 0;
  const pierceRes = input.pierceRes ?? 0;
  const effDef = Math.max(
    0,
    input.def * (1 - Math.min(0.5, Math.max(0, pierce - pierceRes) * 0.001)),
  );

  const baseAtk = input.atk * skillMult;
  let raw = Math.max(baseAtk * CALC_CONSTANTS.finalDamageFixRate, baseAtk - effDef * 0.8);
  raw *= varianceRoll.value;

  if (isCrit) {
    const critBonus = Math.max(
      1.1,
      1.5 + ((input.critDamagePct ?? 0) - (input.critDefensePct ?? 0)) / 100,
    );
    raw *= critBonus;
  }

  const amount = Math.max(1, Math.floor(raw));
  const buffShield = Math.max(0, Math.floor(input.targetShield ?? 0));
  const buffShieldAbsorbed = Math.min(amount, buffShield);
  const afterBuff = amount - buffShieldAbsorbed;

  let mpAbsorbed = 0;
  let mpDrained = 0;
  if (input.useMpShield && (input.targetMp ?? 0) > 0 && afterBuff > 0) {
    const maxMpAbsorb = Math.floor((input.targetMp ?? 0) / CALC_CONSTANTS.shieldMpRatio);
    mpAbsorbed = Math.min(afterBuff, maxMpAbsorb);
    mpDrained = Math.ceil(mpAbsorbed * CALC_CONSTANTS.shieldMpRatio);
  }

  const hpDamage = Math.max(0, afterBuff - mpAbsorbed);
  const shieldAbsorbed = buffShieldAbsorbed + mpAbsorbed;

  return {
    isHit: true,
    isDodge: false,
    isCrit,
    amount,
    shieldAbsorbed,
    buffShieldAbsorbed,
    mpAbsorbed,
    mpDrained,
    hpDamage,
    hitRatePct,
    critRatePct,
    nextSeed: seed,
  };
}

export function calcAlchemyExp(quality: CraftQuality, alchemyLevel: number, success = true): number {
  const base = COMPOUND_ADD_DRUG_EXP[quality] ?? 10;
  const rankFactor = Math.max(1, alchemyLevel);
  const raw = base * rankFactor;
  return success ? raw : Math.max(1, Math.floor(raw * 0.25));
}

export function calcForgeExp(
  quality: CraftQuality,
  forgeLevel: number,
  success: boolean,
  inspired: boolean,
): number {
  const base = FORGE_CONSTANTS.qualityExpFactor[quality] ?? 10;
  const rankFactor = Math.max(1, forgeLevel);
  const raw = base * rankFactor;
  if (!success) {
    return Math.max(1, Math.floor(raw * FORGE_CONSTANTS.failExpMultiplier));
  }
  return inspired ? raw * FORGE_CONSTANTS.inspiredExpMultiplier : raw;
}

export function getAlchemyRankInfo(level: number): { level: number; expReq: number; rateUp: number } {
  const clamped = Math.max(1, Math.min(ALCHEMY_RANKS.length, level));
  return ALCHEMY_RANKS[clamped - 1];
}

export function getForgeRankInfo(level: number): { level: number; expReq: number; rateUp: number } {
  const clamped = Math.max(1, Math.min(FORGE_RANKS.length, level));
  return FORGE_RANKS[clamped - 1];
}
