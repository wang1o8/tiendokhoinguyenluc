import { TEMPLE_STAGES, getItemInfo, getTowerFloorConfig } from '../data/items';
import {
  CALC_CONSTANTS,
  STD_BASE_LEVEL_ATTRIBS,
  STD_LEVEL_CALC,
} from '../data/realms';
import { getActiveSkillDef, getPetDef } from '../data/skills';
import type { CombatEntityState, CultivationPath, GameState } from '../types/game';
import { addItemToInventory, consumeInventoryItem, countInventoryItem } from './crafting';
import type { EngineActionResult } from './cultivation';
import { createEventCollector } from './eventBus';
import { computeDerivedStats, resolveCombatHit } from './formulas';
import { pickOne } from './rng';

export function buildTempleEnemy(stageId: number, isBoss: boolean): CombatEntityState {
  const stage = TEMPLE_STAGES.find((s) => s.id === stageId) ?? TEMPLE_STAGES[0];
  const lv = isBoss ? stage.bossLevel : Math.max(1, stage.bossLevel - 1);
  const slc = STD_LEVEL_CALC[Math.min(35, lv)] ?? STD_LEVEL_CALC[1];
  const sba = STD_BASE_LEVEL_ATTRIBS[Math.min(35, lv)] ?? STD_BASE_LEVEL_ATTRIBS[1];

  const hpMult = isBoss ? 1.45 : 0.65;
  const atkMult = isBoss ? 1.05 : 0.65;
  const defMult = isBoss ? 0.9 : 0.55;

  const maxHp = Math.max(40, Math.round(slc.hp * hpMult));
  const maxMp = Math.max(15, Math.round(slc.mp * hpMult));

  return {
    id: `temple_${stage.id}_${isBoss ? 'boss' : 'mob'}`,
    name: isBoss ? stage.bossName : stage.mobName,
    level: lv,
    isBoss,
    hp: maxHp,
    maxHp,
    mp: maxMp,
    maxMp,
    atkType: lv % 2 === 0 ? 'fa' : 'ti',
    atk: Math.max(5, Math.round(sba.atk * atkMult)),
    def: Math.max(1, Math.round(sba.def * defMult)),
    hit: sba.hit,
    dodge: Math.max(5, Math.round(sba.hit * 0.85)),
    crit: sba.crit,
    critRes: sba.crit,
    attackTimerMs: 1800,
    attackIntervalMs: isBoss ? 2000 : 2400,
  };
}

export function buildTowerEnemy(floor: number): CombatEntityState {
  const cfg = getTowerFloorConfig(floor);
  return {
    id: `tower_${cfg.floor}`,
    name: `${cfg.bossName} (Tầng ${cfg.floor})`,
    level: cfg.level,
    isBoss: true,
    hp: cfg.hp,
    maxHp: cfg.hp,
    mp: Math.max(20, Math.round(cfg.hp * 0.3)),
    maxMp: Math.max(20, Math.round(cfg.hp * 0.3)),
    atkType: cfg.floor % 2 === 0 ? 'fa' : 'ti',
    atk: cfg.atk,
    def: cfg.def,
    hit: cfg.hit,
    dodge: cfg.dodge,
    crit: cfg.crit,
    critRes: cfg.critRes,
    attackTimerMs: 1800,
    attackIntervalMs: 2000,
  };
}

function getPlayerOffenseStats(state: GameState, nowMs: number, skillCategory?: 'hpmp' | 'ti' | 'fa' | 'fabao') {
  const d = computeDerivedStats(state, nowMs);
  let usePath: CultivationPath = state.cultivation.primaryPath;
  if (skillCategory === 'ti') usePath = 'ti';
  else if (skillCategory === 'fa') usePath = 'fa';
  else if (d.mp_attack > d.hp_attack) usePath = 'fa';
  else usePath = 'ti';

  const atk =
    usePath === 'ti'
      ? Math.max(d.hp_attack, Math.round(d.mp_attack * 0.6))
      : Math.max(d.mp_attack, Math.round(d.hp_attack * 0.6));

  return {
    derived: d,
    atk,
    atkHit: usePath === 'ti' ? d.hp_hitrate : d.mp_hitrate,
    atkCrit: d.crit_chance,
    critDamage: d.crit_damage,
    pierce: d.pierce,
  };
}

function handleEnemyDefeated(
  state: GameState,
  enemy: CombatEntityState,
  col: ReturnType<typeof createEventCollector>,
  dissolveType?: 'fire' | 'ice',
): GameState {
  col.anim('enemy', 'die');
  if (dissolveType) {
    col.vfx(`dissolve_${dissolveType}`);
  }
  col.vfx('ef_anim_shengli2', { value: enemy.name });
  col.vfx('ef_UI_baoxiang');
  col.sfx('UI_RewardBig_Pop');

  if (state.combat.mode === 'tower') {
    const cfg = getTowerFloorConfig(state.combat.towerFloor);
    const highest = Math.max(state.world.towerHighestFloor, cfg.floor);
    const nextFloor = Math.min(1500, cfg.floor + 1);

    col.progression('tower_clear', {
      floor: cfg.floor,
      linhThach: cfg.rewardLinhThach,
      coDuyen: cfg.rewardCoDuyen,
      congPhapDiem: cfg.rewardCongPhapDiem,
    });

    return {
      ...state,
      currencies: {
        ...state.currencies,
        linhThach: state.currencies.linhThach + cfg.rewardLinhThach,
        coDuyen: state.currencies.coDuyen + cfg.rewardCoDuyen,
        congPhapDiem: state.currencies.congPhapDiem + cfg.rewardCongPhapDiem,
      },
      world: {
        ...state.world,
        towerHighestFloor: highest,
        towerCurrentFloor: nextFloor,
      },
      combat: {
        ...state.combat,
        enemy: null,
        battleStatus: 'victory',
        killCount: state.combat.killCount + 1,
        linhThachEarned: state.combat.linhThachEarned + cfg.rewardLinhThach,
        combatLog: [
          `Vượt Trấn Yêu Tháp tầng ${cfg.floor}: +${cfg.rewardLinhThach} Linh Thạch, +${cfg.rewardCoDuyen} Cơ Duyên`,
          ...state.combat.combatLog,
        ].slice(0, 20),
      },
    };
  }

  // Bí Cảnh kill
  const stage = TEMPLE_STAGES.find((s) => s.id === state.combat.stageId) ?? TEMPLE_STAGES[0];
  const stageIdx = TEMPLE_STAGES.findIndex((s) => s.id === stage.id);
  const mult = enemy.isBoss ? 3 : 1;
  const ltGain = stage.linhThachPerKill * mult;
  const expGain = stage.expBonusPerKill * mult;

  let seed = state.rngSeed;
  let nextInv = [...state.inventory];
  const dropsEarned = { ...state.combat.dropsEarned };
  const dropCount = enemy.isBoss ? 2 : 1;
  const dropMsgs: string[] = [];

  for (let i = 0; i < dropCount; i++) {
    const picked = pickOne(seed, stage.drops);
    seed = picked.nextSeed;
    const itemId = picked.value;
    nextInv = addItemToInventory(nextInv, itemId, 1);
    dropsEarned[itemId] = (dropsEarned[itemId] ?? 0) + 1;
    dropMsgs.push(`${getItemInfo(itemId).name} x1`);
  }

  const primary = state.cultivation.primaryPath;
  const nextUnlocked = [...state.world.unlockedStageIds];
  const nextCleared = [...state.world.clearedStageIds];

  if (enemy.isBoss) {
    if (!nextCleared.includes(stage.id)) nextCleared.push(stage.id);
    const nextStage = TEMPLE_STAGES[stageIdx + 1];
    if (nextStage && !nextUnlocked.includes(nextStage.id)) {
      nextUnlocked.push(nextStage.id);
    }
  }

  const respawnMob = buildTempleEnemy(stage.id, false);

  return {
    ...state,
    rngSeed: seed,
    currencies: {
      ...state.currencies,
      linhThach: state.currencies.linhThach + ltGain,
    },
    cultivation: {
      ...state.cultivation,
      [primary]: {
        ...state.cultivation[primary],
        exp: state.cultivation[primary].exp + expGain,
      },
    },
    inventory: nextInv,
    world: {
      ...state.world,
      unlockedStageIds: nextUnlocked,
      clearedStageIds: nextCleared,
    },
    quests: {
      ...state.quests,
      enemiesSlain: state.quests.enemiesSlain + 1,
    },
    combat: {
      ...state.combat,
      inBossFight: false,
      enemy: respawnMob,
      battleStatus: 'fighting',
      killCount: state.combat.killCount + 1,
      dropsEarned,
      linhThachEarned: state.combat.linhThachEarned + ltGain,
      combatLog: [
        `Hạ ${enemy.name}: +${ltGain} Linh Thạch, +${expGain} Tu Vi (${dropMsgs.join(', ')})`,
        ...state.combat.combatLog,
      ].slice(0, 20),
    },
  };
}

function executeSkillAttack(
  state: GameState,
  skillId: number,
  nowMs: number,
  col: ReturnType<typeof createEventCollector>,
  isManual: boolean,
): GameState {
  const skillDef = getActiveSkillDef(skillId) ?? getActiveSkillDef(1000)!;
  const skillLv = state.skills.learnedSkills[skillDef.id] ?? 1;
  const enemy = state.combat.enemy;
  if (!enemy) return state;

  const offense = getPlayerOffenseStats(state, nowMs, skillDef.category);
  const nextCooldowns = {
    ...state.combat.skillCooldowns,
    [skillDef.id]: nowMs + skillDef.cooldownSec * 1000,
  };
  const nextManualReadyAt = isManual
    ? nowMs + CALC_CONSTANTS.manualOpCdSec * 1000
    : state.combat.manualOpReadyAt;
  const nextMp = Math.max(0, state.combat.playerMp - skillDef.mpCost);

  col.anim('player', skillDef.anim, skillDef.id);
  col.vfx(skillDef.vfxStart);
  col.sfx(skillDef.sfxEngage);

  // Buff / Shield skill (Tiểu Linh Khiên)
  if (skillDef.shieldPct && skillDef.shieldPct > 0) {
    const shieldAdd = Math.max(10, Math.floor(offense.derived.hp_max * skillDef.shieldPct));
    return {
      ...state,
      combat: {
        ...state.combat,
        playerMp: nextMp,
        playerShield: state.combat.playerShield + shieldAdd,
        skillCooldowns: nextCooldowns,
        manualOpReadyAt: nextManualReadyAt,
        combatLog: [
          `Thi triển ${skillDef.name}: tạo Hộ Thuẫn +${shieldAdd}`,
          ...state.combat.combatLog,
        ].slice(0, 20),
      },
    };
  }

  const effectiveMult = skillDef.multiplier * (1 + 0.05 * Math.max(0, skillLv - 1));
  const hitRes = resolveCombatHit({
    atk: offense.atk,
    def: enemy.def,
    atkHit: offense.atkHit,
    defDodge: enemy.dodge,
    atkCrit: offense.atkCrit,
    defCritRes: enemy.critRes,
    critDamagePct: offense.critDamage,
    pierce: offense.pierce,
    skillMult: effectiveMult,
    seed: state.rngSeed,
  });

  if (hitRes.isDodge) {
    col.anim('enemy', 'dodge');
    col.sfx('Battle_Dodge');
    col.damage('enemy', 0, false, true, 0);
    return {
      ...state,
      rngSeed: hitRes.nextSeed,
      combat: {
        ...state.combat,
        playerMp: nextMp,
        skillCooldowns: nextCooldowns,
        manualOpReadyAt: nextManualReadyAt,
      },
    };
  }

  if (skillDef.vfxHit) {
    col.vfx(skillDef.vfxHit, { value: hitRes.amount });
  }
  if (skillDef.sfxHit) {
    col.sfx(skillDef.sfxHit);
  }
  col.anim('enemy', 'hit_enemy');
  col.damage('enemy', hitRes.hpDamage, hitRes.isCrit, false, 0);

  const remHp = Math.max(0, enemy.hp - hitRes.hpDamage);
  const nextState: GameState = {
    ...state,
    rngSeed: hitRes.nextSeed,
    combat: {
      ...state.combat,
      playerMp: nextMp,
      skillCooldowns: nextCooldowns,
      manualOpReadyAt: nextManualReadyAt,
      enemy: {
        ...enemy,
        hp: remHp,
      },
    },
  };

  if (remHp <= 0) {
    return handleEnemyDefeated(nextState, enemy, col, skillDef.deathDissolve);
  }
  return nextState;
}

export function enterTempleStage(
  state: GameState,
  stageId: number,
  nowMs: number,
): EngineActionResult {
  const stage = TEMPLE_STAGES.find((s) => s.id === stageId);
  if (!stage) {
    return { state, events: [], ok: false, message: 'Không tìm thấy Bí Cảnh này.' };
  }
  const maxLv = Math.max(state.cultivation.ti.level, state.cultivation.fa.level);
  if (maxLv < stage.reqLevel && !state.world.unlockedStageIds.includes(stage.id)) {
    return {
      state,
      events: [],
      ok: false,
      message: `Cần đạt cấp ${stage.reqLevel} để tiến vào ${stage.name}.`,
    };
  }

  const col = createEventCollector(nowMs);
  const derived = computeDerivedStats(state, nowMs);
  const enemy = buildTempleEnemy(stage.id, false);

  col.bgm('BGM_mijinEnter_stinger');
  col.bgm('BGM_mijinLoop');
  col.amb('Amb_mijin_loop');
  col.vfx('ef_yun_open');

  return {
    state: {
      ...state,
      world: {
        ...state.world,
        currentStageId: stage.id,
        unlockedStageIds: state.world.unlockedStageIds.includes(stage.id)
          ? state.world.unlockedStageIds
          : [...state.world.unlockedStageIds, stage.id],
      },
      combat: {
        ...state.combat,
        mode: 'temple',
        stageId: stage.id,
        inBossFight: false,
        enemy,
        playerHp: derived.hp_max,
        playerMaxHp: derived.hp_max,
        playerMp: derived.mp_max,
        playerMaxMp: derived.mp_max,
        playerShield: 0,
        battleStatus: 'fighting',
      },
    },
    events: col.events,
    ok: true,
    message: `Tiến vào Bí Cảnh ${stage.name}!`,
  };
}

export function toggleBossFight(
  state: GameState,
  enableBoss: boolean,
  nowMs: number,
): EngineActionResult {
  const col = createEventCollector(nowMs);
  const stageId = state.combat.stageId;
  const enemy = buildTempleEnemy(stageId, enableBoss);
  const derived = computeDerivedStats(state, nowMs);

  col.bgm(enableBoss ? 'BGM_BattleBoss' : 'BGM_BattleMonsters_loop');

  return {
    state: {
      ...state,
      combat: {
        ...state.combat,
        mode: 'temple',
        inBossFight: enableBoss,
        enemy,
        playerHp: derived.hp_max,
        playerMaxHp: derived.hp_max,
        playerMp: derived.mp_max,
        playerMaxMp: derived.mp_max,
        playerShield: 0,
        battleStatus: 'fighting',
      },
    },
    events: col.events,
    ok: true,
    message: enableBoss ? `Khiêu chiến Thủ Lĩnh ${enemy.name}!` : `Quay lại săn yêu thú thường.`,
  };
}

export function challengeTowerFloor(
  state: GameState,
  floor: number,
  nowMs: number,
): EngineActionResult {
  const targetFloor = Math.max(1, Math.min(1500, Math.floor(floor)));
  if (targetFloor > state.world.towerHighestFloor + 1) {
    return {
      state,
      events: [],
      ok: false,
      message: `Cần vượt qua tầng ${state.world.towerHighestFloor + 1} trước.`,
    };
  }

  const col = createEventCollector(nowMs);
  const derived = computeDerivedStats(state, nowMs);
  const enemy = buildTowerEnemy(targetFloor);

  col.bgm('BGM_zhenyaota');
  col.vfx('ef_yun_open');

  return {
    state: {
      ...state,
      world: {
        ...state.world,
        towerCurrentFloor: targetFloor,
      },
      combat: {
        ...state.combat,
        mode: 'tower',
        towerFloor: targetFloor,
        inBossFight: true,
        enemy,
        playerHp: derived.hp_max,
        playerMaxHp: derived.hp_max,
        playerMp: derived.mp_max,
        playerMaxMp: derived.mp_max,
        playerShield: 0,
        battleStatus: 'fighting',
      },
    },
    events: col.events,
    ok: true,
    message: `Khiêu chiến Trấn Yêu Tháp Tầng ${targetFloor}: ${enemy.name}!`,
  };
}

export function sweepTower(state: GameState, nowMs: number): EngineActionResult {
  const highest = state.world.towerHighestFloor;
  if (highest < 1) {
    return { state, events: [], ok: false, message: 'Chưa vượt tầng Tháp nào để Quét.' };
  }
  if (state.world.towerSweptToday) {
    return { state, events: [], ok: false, message: 'Hôm nay đã Quét Trấn Yêu Tháp rồi.' };
  }

  let lt = 0;
  let cd = 0;
  let cpd = 0;
  for (let f = 1; f <= highest; f++) {
    const cfg = getTowerFloorConfig(f);
    lt += Math.round(cfg.rewardLinhThach * 0.6);
    cd += Math.round(cfg.rewardCoDuyen * 0.5);
    cpd += Math.round(cfg.rewardCongPhapDiem * 0.6);
  }

  const col = createEventCollector(nowMs);
  col.sfx('UI_RewardBig_Pop');
  col.vfx('ef_UI_get_reward', { value: `Quét ${highest} tầng` });
  col.progression('tower_clear', { sweep: true, highestFloor: highest, lt, cd, cpd });

  return {
    state: {
      ...state,
      currencies: {
        ...state.currencies,
        linhThach: state.currencies.linhThach + lt,
        coDuyen: state.currencies.coDuyen + cd,
        congPhapDiem: state.currencies.congPhapDiem + cpd,
      },
      world: {
        ...state.world,
        towerSweptToday: true,
      },
    },
    events: col.events,
    ok: true,
    message: `Quét ${highest} tầng Tháp: +${lt} Linh Thạch, +${cd} Cơ Duyên, +${cpd} Công Pháp Điểm!`,
  };
}

export function castManualSkill(
  state: GameState,
  skillId: number,
  nowMs: number,
): EngineActionResult {
  if (state.combat.battleStatus !== 'fighting' || !state.combat.enemy) {
    return { state, events: [], ok: false, message: 'Không có mục tiêu chiến đấu.' };
  }
  if (nowMs < state.combat.manualOpReadyAt) {
    return { state, events: [], ok: false, message: 'Đang hồi chiêu chung (0.8s).' };
  }
  const skillDef = getActiveSkillDef(skillId);
  if (!skillDef) {
    return { state, events: [], ok: false, message: 'Thần Thông không tồn tại.' };
  }
  if ((state.skills.learnedSkills[skillId] ?? 0) <= 0 && skillId !== 1000) {
    return { state, events: [], ok: false, message: 'Chưa lĩnh ngộ Thần Thông này.' };
  }
  const readyAt = state.combat.skillCooldowns[skillId] ?? 0;
  if (nowMs < readyAt) {
    return { state, events: [], ok: false, message: `${skillDef.name} đang hồi chiêu.` };
  }
  if (state.combat.playerMp < skillDef.mpCost) {
    return { state, events: [], ok: false, message: 'Chân Nguyên không đủ.' };
  }

  const col = createEventCollector(nowMs);
  const nextState = executeSkillAttack(state, skillId, nowMs, col, true);
  return {
    state: nextState,
    events: col.events,
    ok: true,
  };
}

export function useCombatPill(state: GameState, nowMs: number): EngineActionResult {
  if (nowMs < state.combat.drugReadyAt) {
    const remSec = Math.ceil((state.combat.drugReadyAt - nowMs) / 1000);
    return { state, events: [], ok: false, message: `Đan dược hồi chiêu còn ${remSec}s.` };
  }
  if (countInventoryItem(state.inventory, 63801) < 1) {
    return { state, events: [], ok: false, message: 'Không còn Hồi Linh Đan trong túi.' };
  }

  const col = createEventCollector(nowMs);
  const derived = computeDerivedStats(state, nowMs);
  const healHp = Math.max(1, Math.floor(derived.hp_max * 0.35));
  const healMp = Math.max(1, Math.floor(derived.mp_max * 0.35));
  const nextInv = consumeInventoryItem(state.inventory, 63801, 1);

  col.sfx('UI_TakePill_fb');
  col.vfx('ef_UI_get_reward', { value: `+${healHp} HP` });

  return {
    state: {
      ...state,
      inventory: nextInv,
      combat: {
        ...state.combat,
        playerHp: Math.min(derived.hp_max, state.combat.playerHp + healHp),
        playerMp: Math.min(derived.mp_max, state.combat.playerMp + healMp),
        drugReadyAt: nowMs + CALC_CONSTANTS.drugCdSec * 1000,
        combatLog: [
          `Dùng Hồi Linh Đan: hồi +${healHp} Khí Huyết, +${healMp} Chân Nguyên`,
          ...state.combat.combatLog,
        ].slice(0, 20),
      },
    },
    events: col.events,
    ok: true,
    message: `Hồi phục +${healHp} Khí Huyết & +${healMp} Chân Nguyên.`,
  };
}

export function stepCombat(
  state: GameState,
  dtMs: number,
  nowMs: number,
): EngineActionResult {
  if (!state.created || dtMs <= 0) {
    return { state, events: [], ok: true };
  }

  // Auto-respawn in temple mode if idle/victory without enemy
  let cur = state;
  if (cur.combat.mode === 'temple' && (!cur.combat.enemy || cur.combat.battleStatus !== 'fighting')) {
    const derived = computeDerivedStats(cur, nowMs);
    cur = {
      ...cur,
      combat: {
        ...cur.combat,
        enemy: buildTempleEnemy(cur.combat.stageId, cur.combat.inBossFight),
        playerMaxHp: derived.hp_max,
        playerMaxMp: derived.mp_max,
        playerHp: Math.min(derived.hp_max, Math.max(1, cur.combat.playerHp)),
        playerMp: Math.min(derived.mp_max, Math.max(1, cur.combat.playerMp)),
        battleStatus: 'fighting',
      },
    };
  }

  if (cur.combat.battleStatus !== 'fighting' || !cur.combat.enemy) {
    return { state: cur, events: [], ok: true };
  }

  const col = createEventCollector(nowMs);
  const derived = computeDerivedStats(cur, nowMs);
  const dtSec = dtMs / 1000;

  // Passive combat regeneration
  const hpRegen = Math.floor(derived.recovery_hp * dtSec);
  const mpRegen = Math.max(1, Math.floor((derived.recovery_mp + derived.mp_max * 0.02) * dtSec));
  cur = {
    ...cur,
    combat: {
      ...cur.combat,
      playerMaxHp: derived.hp_max,
      playerMaxMp: derived.mp_max,
      playerHp: Math.min(derived.hp_max, cur.combat.playerHp + hpRegen),
      playerMp: Math.min(derived.mp_max, cur.combat.playerMp + mpRegen),
    },
  };

  // 1. Player auto-cast skill
  if (cur.combat.autoSkill && cur.combat.enemy) {
    let chosenSkillId: number | null = null;
    for (const slotId of cur.skills.equippedLoadout) {
      if (slotId !== null) {
        const def = getActiveSkillDef(slotId);
        const cdReady = (cur.combat.skillCooldowns[slotId] ?? 0) <= nowMs;
        if (def && cdReady && cur.combat.playerMp >= def.mpCost) {
          chosenSkillId = slotId;
          break;
        }
      }
    }
    if (chosenSkillId === null && (cur.combat.skillCooldowns[1000] ?? 0) <= nowMs) {
      chosenSkillId = 1000;
    }
    if (chosenSkillId !== null) {
      cur = executeSkillAttack(cur, chosenSkillId, nowMs, col, false);
    }
  }

  // If battle ended from player attack
  if (cur.combat.battleStatus !== 'fighting' || !cur.combat.enemy) {
    return { state: cur, events: col.events, ok: true };
  }

  // 2. Pet attack tick
  if (cur.pets.activePetId !== null && cur.combat.enemy) {
    const petDef = getPetDef(cur.pets.activePetId);
    const ownedPet = cur.pets.owned[cur.pets.activePetId];
    if (petDef && ownedPet) {
      let nextPetTimer = cur.combat.petAttackTimerMs - dtMs;
      if (nextPetTimer <= 0) {
        nextPetTimer = petDef.attackIntervalMs;
        col.anim('pet', 'pet_attack');
        const baseAtk =
          petDef.atkType === 'ti' ? derived.hp_attack : derived.mp_attack;
        const petEnemy = cur.combat.enemy;
        const petHit = resolveCombatHit({
          atk: Math.max(10, Math.round(baseAtk * petDef.damageMultiplier * (1 + (ownedPet.level - 1) * 0.1))),
          def: petEnemy.def,
          atkHit: derived.hp_hitrate,
          defDodge: petEnemy.dodge,
          atkCrit: derived.crit_chance,
          defCritRes: petEnemy.critRes,
          seed: cur.rngSeed,
        });
        cur = { ...cur, rngSeed: petHit.nextSeed };
        if (petHit.isHit) {
          col.damage('enemy', petHit.hpDamage, petHit.isCrit, false, 0);
          col.vfx('hit1', { value: petHit.hpDamage });
          const remEnemyHp = Math.max(0, petEnemy.hp - petHit.hpDamage);
          const updatedEnemy: CombatEntityState = { ...petEnemy, hp: remEnemyHp };
          cur = {
            ...cur,
            combat: {
              ...cur.combat,
              enemy: updatedEnemy,
              petAttackTimerMs: nextPetTimer,
            },
          };
          if (remEnemyHp <= 0) {
            cur = handleEnemyDefeated(cur, updatedEnemy, col);
          }
        } else {
          cur = { ...cur, combat: { ...cur.combat, petAttackTimerMs: nextPetTimer } };
        }
      } else {
        cur = { ...cur, combat: { ...cur.combat, petAttackTimerMs: nextPetTimer } };
      }
    }
  }

  // If battle ended from pet attack
  if (cur.combat.battleStatus !== 'fighting' || !cur.combat.enemy) {
    return { state: cur, events: col.events, ok: true };
  }

  // 3. Enemy attack tick
  const enemy = cur.combat.enemy;
  const nextEnemyTimer = enemy.attackTimerMs - dtMs;
  if (nextEnemyTimer <= 0) {
    col.anim('enemy', 'enemy_attack');
    const playerDef =
      enemy.atkType === 'ti' ? derived.hp_defense : derived.mp_defense;
    const playerDodge =
      enemy.atkType === 'ti' ? derived.hp_dodge : derived.mp_dodge;

    const enemyHit = resolveCombatHit({
      atk: enemy.atk,
      def: playerDef,
      atkHit: enemy.hit,
      defDodge: playerDodge,
      atkCrit: enemy.crit,
      defCritRes: derived.crit_resistance,
      critDefensePct: derived.crit_defense,
      pierceRes: derived.pierce_resistance,
      targetShield: cur.combat.playerShield,
      seed: cur.rngSeed,
    });

    cur = { ...cur, rngSeed: enemyHit.nextSeed };

    if (enemyHit.isDodge) {
      col.anim('player', 'dodge');
      col.sfx('Battle_Dodge');
      col.damage('player', 0, false, true, 0);
      cur = {
        ...cur,
        combat: {
          ...cur.combat,
          enemy: { ...enemy, attackTimerMs: enemy.attackIntervalMs },
        },
      };
    } else {
      col.anim('player', 'hit');
      col.damage(
        'player',
        enemyHit.hpDamage,
        enemyHit.isCrit,
        false,
        enemyHit.shieldAbsorbed,
      );
      const nextPlayerHp = Math.max(0, cur.combat.playerHp - enemyHit.hpDamage);
      const nextShield = Math.max(
        0,
        cur.combat.playerShield - enemyHit.buffShieldAbsorbed,
      );

      if (nextPlayerHp <= 0) {
        col.anim('player', 'die');
        col.vfx('ef_anim_shibai2');
        if (cur.combat.mode === 'tower') {
          cur = {
            ...cur,
            combat: {
              ...cur.combat,
              playerHp: derived.hp_max,
              playerMp: derived.mp_max,
              playerShield: 0,
              enemy: null,
              battleStatus: 'defeat',
              combatLog: [
                `Thất bại tại ${enemy.name}! Hãy tăng cường Chiến Lực.`,
                ...cur.combat.combatLog,
              ].slice(0, 20),
            },
          };
        } else {
          // Bí Cảnh defeat: fall back from boss & recover
          const respawn = buildTempleEnemy(cur.combat.stageId, false);
          cur = {
            ...cur,
            combat: {
              ...cur.combat,
              inBossFight: false,
              playerHp: Math.max(1, Math.floor(derived.hp_max * 0.6)),
              playerMp: Math.max(1, Math.floor(derived.mp_max * 0.6)),
              playerShield: 0,
              enemy: respawn,
              battleStatus: 'fighting',
              combatLog: [
                `Bị ${enemy.name} đánh bại, hồi phục và tiếp tục rèn luyện.`,
                ...cur.combat.combatLog,
              ].slice(0, 20),
            },
          };
        }
      } else {
        cur = {
          ...cur,
          combat: {
            ...cur.combat,
            playerHp: nextPlayerHp,
            playerShield: nextShield,
            enemy: { ...enemy, attackTimerMs: enemy.attackIntervalMs },
          },
        };
      }
    }
  } else {
    cur = {
      ...cur,
      combat: {
        ...cur.combat,
        enemy: { ...enemy, attackTimerMs: nextEnemyTimer },
      },
    };
  }

  return { state: cur, events: col.events, ok: true };
}

export function setCombatAutoSkill(state: GameState, autoSkill: boolean): GameState {
  return {
    ...state,
    combat: {
      ...state.combat,
      autoSkill,
    },
  };
}
