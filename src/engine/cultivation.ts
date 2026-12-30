import {
  CALC_CONSTANTS,
  DUJIE_ATTACK_LIST,
  STD_SUB_LEVEL_CALC,
  getStageForLevel,
  getSubLayerExpRequired,
  isMajorTribulationBreakthrough,
} from '../data/realms';
import { ALCHEMY_RECIPES } from '../data/items';
import type { GameEvent } from '../types/events';
import type { CultivationPath, GameState, TribulationStrikeResult } from '../types/game';
import { createEventCollector } from './eventBus';
import {
  calcBreakthroughChance,
  calcDujieBaseDamage,
  calcDujieStrikeDamage,
  computeDerivedStats,
  rollYunqiMultiplier,
} from './formulas';
import { rollPercent } from './rng';

export interface EngineActionResult {
  state: GameState;
  events: GameEvent[];
  ok: boolean;
  message?: string;
}

function getPathState(state: GameState, path: CultivationPath) {
  return path === 'ti' ? state.cultivation.ti : state.cultivation.fa;
}

export function tickCultivation(
  state: GameState,
  dtMs: number,
  nowMs: number,
): EngineActionResult {
  if (!state.created || dtMs <= 0) {
    return { state, events: [], ok: true };
  }

  const derived = computeDerivedStats(state, nowMs);
  const dtSec = dtMs / 1000;

  const tiGain = Math.floor(derived.ti_exp_per_sec * dtSec);
  const faGain = Math.floor(derived.fa_exp_per_sec * dtSec);

  const nextTiExp =
    state.cultivation.primaryPath === 'ti' || state.cultivation.dualPathUnlocked
      ? state.cultivation.ti.exp + tiGain
      : state.cultivation.ti.exp;
  const nextFaExp =
    state.cultivation.primaryPath === 'fa' || state.cultivation.dualPathUnlocked
      ? state.cultivation.fa.exp + faGain
      : state.cultivation.fa.exp;

  const taoMs = CALC_CONSTANTS.taoAgeSeconds * 1000;
  const totalTaoMs = state.cultivation.daoNienProgressMs + dtMs;
  const daoNienAdd = Math.floor(totalTaoMs / taoMs);
  const remTaoMs = totalTaoMs % taoMs;

  const nextState: GameState = {
    ...state,
    cultivation: {
      ...state.cultivation,
      daoNien: state.cultivation.daoNien + daoNienAdd,
      daoNienProgressMs: remTaoMs,
      ti: { ...state.cultivation.ti, exp: nextTiExp },
      fa: { ...state.cultivation.fa, exp: nextFaExp },
    },
    quests: {
      ...state.quests,
      cultivateTicks: state.quests.cultivateTicks + 1,
    },
    lastTickAt: nowMs,
  };

  return { state: nextState, events: [], ok: true };
}

export function triggerYunqi(state: GameState, nowMs: number): EngineActionResult {
  const col = createEventCollector(nowMs);
  const derived = computeDerivedStats(state, nowMs);
  const { multiplier, nextSeed } = rollYunqiMultiplier(state.rngSeed);

  const primary = state.cultivation.primaryPath;
  const primaryRate = primary === 'ti' ? derived.ti_exp_per_sec : derived.fa_exp_per_sec;
  const secondaryRate = primary === 'ti' ? derived.fa_exp_per_sec : derived.ti_exp_per_sec;

  const primaryGain = Math.max(1, Math.floor(primaryRate * 30 * multiplier));
  const secondaryGain = state.cultivation.dualPathUnlocked
    ? Math.max(1, Math.floor(secondaryRate * 30 * multiplier))
    : 0;

  const nextTiExp =
    primary === 'ti'
      ? state.cultivation.ti.exp + primaryGain
      : state.cultivation.ti.exp + secondaryGain;
  const nextFaExp =
    primary === 'fa'
      ? state.cultivation.fa.exp + primaryGain
      : state.cultivation.fa.exp + secondaryGain;

  col.anim('player', 'meditating');
  col.sfx('SFX_yunqi_fb');
  if (multiplier >= 10) col.sfx('SFX_tuna_10x');
  else if (multiplier >= 5) col.sfx('SFX_tuna_5x');
  else if (multiplier >= 2) col.sfx('SFX_tuna_3x');
  col.sfx('UI_tunaCollect');

  col.vfx(primary === 'ti' ? 'UI_xiuwei_buff_hp' : 'UI_xiuwei_buff_mp', {
    value: `${multiplier}x`,
  });
  col.vfx(primary === 'ti' ? 'ef_UI_hpjingyan' : 'ef_UI_mpjingyan', {
    value: `+${primaryGain}`,
  });

  const nextState: GameState = {
    ...state,
    rngSeed: nextSeed,
    cultivation: {
      ...state.cultivation,
      yunqiCount: state.cultivation.yunqiCount + 1,
      lastYunqiAt: nowMs,
      lastYunqiMult: multiplier,
      ti: { ...state.cultivation.ti, exp: nextTiExp },
      fa: { ...state.cultivation.fa, exp: nextFaExp },
    },
    quests: {
      ...state.quests,
      yunqiUsed: state.quests.yunqiUsed + 1,
    },
  };

  return {
    state: nextState,
    events: col.events,
    ok: true,
    message: `Thổ Nạp bạo kích ${multiplier}x (+${primaryGain} Tu Vi)`,
  };
}

export function queueBreakthroughPill(
  state: GameState,
  path: CultivationPath,
  nowMs: number,
): EngineActionResult {
  const col = createEventCollector(nowMs);
  const pathState = getPathState(state, path);
  const chanceInfo = calcBreakthroughChance(
    path,
    pathState.level,
    pathState.failStreak,
    pathState.breakthroughPillsQueued,
  );
  if (!chanceInfo.pillId) {
    return { state, events: [], ok: false, message: 'Cảnh giới hiện tại không cần Đan dược đột phá.' };
  }
  const idx = state.inventory.findIndex((i) => i.itemId === chanceInfo.pillId && i.quantity > 0);
  if (idx === -1) {
    return { state, events: [], ok: false, message: 'Không có Đan dược đột phá phù hợp trong túi.' };
  }
  if (chanceInfo.chancePct >= chanceInfo.maxRate) {
    return { state, events: [], ok: false, message: 'Tỷ lệ đột phá đã đạt giới hạn tối đa.' };
  }

  const nextInv = state.inventory
    .map((item, i) => (i === idx ? { ...item, quantity: item.quantity - 1 } : item))
    .filter((item) => item.quantity > 0);

  col.sfx('UI_TakePill_fb');
  col.vfx('ef_UI_get_reward', { value: `+${chanceInfo.addRate}%` });

  const updatedPath = {
    ...pathState,
    breakthroughPillsQueued: pathState.breakthroughPillsQueued + 1,
  };

  return {
    state: {
      ...state,
      inventory: nextInv,
      cultivation: {
        ...state.cultivation,
        [path]: updatedPath,
      },
    },
    events: col.events,
    ok: true,
    message: `Đã dùng đan trợ lực (+${chanceInfo.addRate}% tỷ lệ đột phá).`,
  };
}

export function attemptBreakthrough(
  state: GameState,
  path: CultivationPath,
  nowMs: number,
): EngineActionResult {
  const col = createEventCollector(nowMs);
  const pathState = getPathState(state, path);

  if (path === 'fa' && state.cultivation.primaryPath !== 'fa' && !state.cultivation.dualPathUnlocked) {
    return { state, events: [], ok: false, message: 'Đạt cấp 15 mới khai mở Song Tu Pháp.' };
  }
  if (path === 'ti' && state.cultivation.primaryPath !== 'ti' && !state.cultivation.dualPathUnlocked) {
    return { state, events: [], ok: false, message: 'Đạt cấp 15 mới khai mở Song Tu Thể.' };
  }
  if (pathState.level >= CALC_CONSTANTS.maxMortalLevel && state.cultivation.ascended) {
    return { state, events: [], ok: false, message: 'Đã Phi Thăng Linh Giới!' };
  }

  const req = getSubLayerExpRequired(pathState.level, pathState.subLayer);
  if (pathState.exp < req) {
    return { state, events: [], ok: false, message: 'Tu Vi chưa đủ để đột phá.' };
  }

  const curve = STD_SUB_LEVEL_CALC[pathState.level];
  const isSubLayerAdvance = Boolean(curve && pathState.subLayer < curve.subLevelNum - 1);

  if (isSubLayerAdvance) {
    col.anim('player', 'breakthrough');
    col.sfx('SFX_xiaotupo');
    col.sfx('SFX_tupoSuccess_fb');
    col.vfx('ef_UI_zdl', { value: `Tầng ${pathState.subLayer + 1}` });
    col.progression('breakthrough', {
      path,
      kind: 'sublayer',
      level: pathState.level,
      subLayer: pathState.subLayer + 1,
      success: true,
    });

    const updatedPath = {
      ...pathState,
      subLayer: pathState.subLayer + 1,
      exp: Math.max(0, pathState.exp - req),
      totalBreakthroughs: pathState.totalBreakthroughs + 1,
    };

    return {
      state: {
        ...state,
        cultivation: {
          ...state.cultivation,
          [path]: updatedPath,
        },
      },
      events: col.events,
      ok: true,
      message: 'Đột phá tiểu tầng thành công!',
    };
  }

  // Major 9-strike Độ Kiếp check (entering Lv 15, 18, 21, 24, 27, 30, 33, or Phi Thăng at Lv 35)
  const isPhiThang = pathState.level >= CALC_CONSTANTS.maxMortalLevel && !state.cultivation.ascended;
  if (isMajorTribulationBreakthrough(pathState.level) || isPhiThang) {
    return startTribulation(state, path, nowMs);
  }

  // Standard level breakthrough
  const chanceInfo = calcBreakthroughChance(
    path,
    pathState.level,
    pathState.failStreak,
    pathState.breakthroughPillsQueued,
  );
  const { value: success, nextSeed } = rollPercent(state.rngSeed, chanceInfo.chancePct);

  if (success) {
    const newLevel = Math.min(CALC_CONSTANTS.maxMortalLevel, pathState.level + 1);
    const prevStage = getStageForLevel(pathState.level).stage;
    const nextStage = getStageForLevel(newLevel).stage;
    const unlockDual =
      state.cultivation.dualPathUnlocked || newLevel >= CALC_CONSTANTS.unlockOtherAshramLevel;

    col.anim('player', 'breakthrough');
    col.sfx(nextStage > prevStage ? 'SFX_datupo' : 'SFX_xiaotupo');
    col.sfx('SFX_tupoSuccess_fb');
    col.vfx('ef_UI_zdl', { value: `Lv ${newLevel}` });
    col.vfx('ef_UI_get_reward', { value: `Cấp ${newLevel}` });
    col.progression('breakthrough', {
      path,
      kind: 'level',
      fromLevel: pathState.level,
      toLevel: newLevel,
      success: true,
    });

    const updatedPath = {
      ...pathState,
      level: newLevel,
      subLayer: 0,
      exp: Math.max(0, pathState.exp - req),
      failStreak: 0,
      breakthroughPillsQueued: 0,
      totalBreakthroughs: pathState.totalBreakthroughs + 1,
    };

    const nextWorldStages = [...state.world.unlockedStageIds];
    const nextStatePre: GameState = {
      ...state,
      rngSeed: nextSeed,
      cultivation: {
        ...state.cultivation,
        dualPathUnlocked: unlockDual,
        [path]: updatedPath,
      },
      world: {
        ...state.world,
        unlockedStageIds: nextWorldStages,
      },
    };

    const derived = computeDerivedStats(nextStatePre, nowMs);
    return {
      state: {
        ...nextStatePre,
        combat: {
          ...nextStatePre.combat,
          playerHp: derived.hp_max,
          playerMaxHp: derived.hp_max,
          playerMp: derived.mp_max,
          playerMaxMp: derived.mp_max,
        },
      },
      events: col.events,
      ok: true,
      message: `Đột phá thành công đạt cảnh giới cấp ${newLevel}!`,
    };
  }

  // Failed breakthrough -> punish timer mitigated by pill quality
  const pillDef = chanceInfo.pillId
    ? ALCHEMY_RECIPES.find((r) => r.pillId === chanceInfo.pillId)
    : undefined;
  const reducePct =
    pathState.breakthroughPillsQueued > 0 && pillDef
      ? CALC_CONSTANTS.drugReducePunishRate[pillDef.quality] ?? 0
      : 0;
  const effectivePunishSec = Math.round(chanceInfo.punishSec * (1 - reducePct / 100));

  col.sfx('SFX_tupofail_fb');
  col.progression('breakthrough', {
    path,
    kind: 'level',
    fromLevel: pathState.level,
    success: false,
    failStreak: pathState.failStreak + 1,
    punishSec: effectivePunishSec,
  });

  const updatedPath = {
    ...pathState,
    exp: Math.max(0, Math.floor(req * 0.7)),
    failStreak: pathState.failStreak + 1,
    punishUntil: effectivePunishSec > 0 ? nowMs + effectivePunishSec * 1000 : pathState.punishUntil,
    breakthroughPillsQueued: 0,
  };

  return {
    state: {
      ...state,
      rngSeed: nextSeed,
      cultivation: {
        ...state.cultivation,
        [path]: updatedPath,
      },
    },
    events: col.events,
    ok: false,
    message: `Đột phá thất bại! Tổn thất tu vi${effectivePunishSec > 0 ? ` và suy yếu ${effectivePunishSec}s` : ''}.`,
  };
}

export function startTribulation(
  state: GameState,
  path: CultivationPath,
  nowMs: number,
): EngineActionResult {
  const col = createEventCollector(nowMs);
  const pathState = getPathState(state, path);
  const derived = computeDerivedStats(state, nowMs);

  const isPhiThang = pathState.level >= CALC_CONSTANTS.maxMortalLevel;
  const toLevel = isPhiThang ? CALC_CONSTANTS.maxMortalLevel : pathState.level + 1;
  const targetStage = getStageForLevel(toLevel).stage;
  const baseDamage = calcDujieBaseDamage(path, pathState.level, targetStage);

  col.bgm('BGM_BattleBoss');
  col.amb('Amb_dujie_loop');
  col.anim('player', 'tribulation');

  const nextState: GameState = {
    ...state,
    combat: {
      ...state.combat,
      playerHp: derived.hp_max,
      playerMaxHp: derived.hp_max,
      playerMp: derived.mp_max,
      playerMaxMp: derived.mp_max,
    },
    tribulation: {
      active: true,
      path,
      fromLevel: pathState.level,
      toLevel,
      stage: targetStage,
      baseDamage,
      currentStrike: 0,
      totalStrikes: DUJIE_ATTACK_LIST.length,
      strikes: [],
      status: 'striking',
      startedAt: nowMs,
    },
  };

  return {
    state: nextState,
    events: col.events,
    ok: true,
    message: isPhiThang ? 'Thiên Kiếp Phi Thăng giáng lâm!' : 'Lôi Kiếp đột phá đại cảnh giới bắt đầu!',
  };
}

export function stepTribulationStrike(state: GameState, nowMs: number): EngineActionResult {
  const trib = state.tribulation;
  if (!trib || !trib.active || trib.status !== 'striking') {
    return { state, events: [], ok: false, message: 'Không có Thiên Kiếp đang diễn ra.' };
  }

  const col = createEventCollector(nowMs);
  const strikeIdx = trib.currentStrike;
  const mult = DUJIE_ATTACK_LIST[strikeIdx] ?? 10;
  const rawDamage = calcDujieStrikeDamage(trib.baseDamage, strikeIdx);

  const curMp = state.combat.playerMp;
  const curHp = state.combat.playerHp;

  const shieldAbsorbed = Math.min(rawDamage, Math.floor(curMp / CALC_CONSTANTS.shieldMpRatio));
  const mpDrain = Math.ceil(shieldAbsorbed * CALC_CONSTANTS.shieldMpRatio);
  const hpDamage = Math.max(0, rawDamage - shieldAbsorbed);

  const remainingMp = Math.max(0, curMp - mpDrain);
  const remainingHp = Math.max(0, curHp - hpDamage);
  const survived = remainingHp > 0;

  const strikeResult: TribulationStrikeResult = {
    strikeIndex: strikeIdx + 1,
    multiplier: mult,
    rawDamage,
    shieldAbsorbed,
    hpDamage,
    remainingHp,
    remainingMp,
    survived,
  };

  const nextStrikes = [...trib.strikes, strikeResult];
  const nextStrikeCount = strikeIdx + 1;

  col.anim('player', 'tribulation');
  col.vfx('thunder1', { value: `Kiếp Lôi #${strikeIdx + 1}` });
  col.vfx('hit2', { value: `-${hpDamage}` });
  col.sfx(`SFX_Thunder_fb_${strikeIdx + 1}`);
  col.damage('player', hpDamage, false, false, shieldAbsorbed);
  col.progression('tribulation_strike', {
    strikeIndex: strikeIdx + 1,
    rawDamage,
    shieldAbsorbed,
    hpDamage,
    survived,
  });

  const path = trib.path;
  const pathState = getPathState(state, path);
  const req = getSubLayerExpRequired(pathState.level, pathState.subLayer);

  if (!survived) {
    const chanceInfo = calcBreakthroughChance(path, pathState.level, pathState.failStreak, 0);
    const punishSec = Math.round(chanceInfo.punishSec * 0.5);
    col.anim('player', 'die');
    col.sfx('SFX_tupofail_fb');
    col.bgm('BGM_PlayLogic');
    col.amb('Amb_dongfu_loop');
    col.progression('tribulation_fail', {
      path,
      fromLevel: trib.fromLevel,
      toLevel: trib.toLevel,
      strikeIndex: strikeIdx + 1,
    });

    const updatedPath = {
      ...pathState,
      exp: Math.max(0, Math.floor(req * 0.7)),
      failStreak: pathState.failStreak + 1,
      punishUntil: punishSec > 0 ? nowMs + punishSec * 1000 : pathState.punishUntil,
      breakthroughPillsQueued: 0,
    };

    return {
      state: {
        ...state,
        cultivation: {
          ...state.cultivation,
          [path]: updatedPath,
        },
        combat: {
          ...state.combat,
          playerHp: 0,
          playerMp: remainingMp,
        },
        tribulation: {
          ...trib,
          active: false,
          currentStrike: nextStrikeCount,
          strikes: nextStrikes,
          status: 'failed',
        },
      },
      events: col.events,
      ok: false,
      message: `Độ Kiếp thất bại ở đạo lôi thứ ${strikeIdx + 1}!`,
    };
  }

  if (nextStrikeCount >= trib.totalStrikes) {
    const isPhiThang = trib.fromLevel >= CALC_CONSTANTS.maxMortalLevel;
    const newLevel = isPhiThang ? CALC_CONSTANTS.maxMortalLevel : trib.toLevel;
    const unlockDual =
      state.cultivation.dualPathUnlocked || newLevel >= CALC_CONSTANTS.unlockOtherAshramLevel;

    col.anim('player', 'breakthrough');
    col.sfx('SFX_datupo');
    col.sfx('SFX_tupoSuccess_fb');
    col.vfx('ef_UI_zdl', { value: isPhiThang ? 'Phi Thăng!' : `Lv ${newLevel}` });
    col.vfx('ef_UI_get_reward', { value: isPhiThang ? 'Phi Thăng Linh Giới' : `Cấp ${newLevel}` });
    col.bgm('BGM_PlayLogic');
    col.amb('Amb_dongfu_loop');
    col.progression('tribulation_pass', {
      path,
      fromLevel: trib.fromLevel,
      toLevel: newLevel,
      phiThang: isPhiThang,
    });

    const updatedPath = {
      ...pathState,
      level: newLevel,
      subLayer: 0,
      exp: Math.max(0, pathState.exp - req),
      failStreak: 0,
      breakthroughPillsQueued: 0,
      totalBreakthroughs: pathState.totalBreakthroughs + 1,
    };

    const nextPre: GameState = {
      ...state,
      cultivation: {
        ...state.cultivation,
        dualPathUnlocked: unlockDual,
        ascended: state.cultivation.ascended || isPhiThang,
        [path]: updatedPath,
      },
      tribulation: {
        ...trib,
        active: false,
        currentStrike: nextStrikeCount,
        strikes: nextStrikes,
        status: 'passed',
      },
    };
    const derived = computeDerivedStats(nextPre, nowMs);

    return {
      state: {
        ...nextPre,
        combat: {
          ...nextPre.combat,
          playerHp: derived.hp_max,
          playerMaxHp: derived.hp_max,
          playerMp: derived.mp_max,
          playerMaxMp: derived.mp_max,
        },
      },
      events: col.events,
      ok: true,
      message: isPhiThang
        ? 'Vượt qua 9 đạo Thiên Kiếp — Phi Thăng Linh Giới!'
        : `Độ Kiếp thành công! Đạt cảnh giới cấp ${newLevel}!`,
    };
  }

  return {
    state: {
      ...state,
      combat: {
        ...state.combat,
        playerHp: remainingHp,
        playerMp: remainingMp,
      },
      tribulation: {
        ...trib,
        currentStrike: nextStrikeCount,
        strikes: nextStrikes,
      },
    },
    events: col.events,
    ok: true,
  };
}

export function resolveTribulation(state: GameState, nowMs: number): EngineActionResult {
  let cur = state;
  const allEvents: GameEvent[] = [];
  let guard = 0;
  while (cur.tribulation?.active && cur.tribulation.status === 'striking' && guard < 12) {
    const res = stepTribulationStrike(cur, nowMs);
    cur = res.state;
    allEvents.push(...res.events);
    guard++;
  }
  return {
    state: cur,
    events: allEvents,
    ok: cur.tribulation?.status === 'passed',
    message:
      cur.tribulation?.status === 'passed'
        ? 'Độ Kiếp viên mãn!'
        : 'Độ Kiếp thất bại!',
  };
}

export function dismissTribulationModal(state: GameState, nowMs: number): EngineActionResult {
  const derived = computeDerivedStats(state, nowMs);
  return {
    state: {
      ...state,
      tribulation: null,
      combat: {
        ...state.combat,
        playerHp: Math.max(derived.hp_max, state.combat.playerHp),
        playerMaxHp: derived.hp_max,
        playerMp: Math.max(derived.mp_max, state.combat.playerMp),
        playerMaxMp: derived.mp_max,
      },
    },
    events: [],
    ok: true,
  };
}

export function getHouseEnergyUpgradeCost(energyLevel: number): number {
  return Math.round(100 * Math.pow(1.6, Math.max(0, energyLevel - 1)));
}

export function upgradeHouseEnergy(state: GameState, nowMs: number): EngineActionResult {
  const col = createEventCollector(nowMs);
  const cost = getHouseEnergyUpgradeCost(state.house.energyLevel);
  if (state.currencies.linhThach < cost) {
    return { state, events: [], ok: false, message: `Cần ${cost} Linh Thạch để nâng cấp Tụ Linh Trận.` };
  }

  const nextLevel = state.house.energyLevel + 1;
  const nextEnergy = CALC_CONSTANTS.defaultHouseEnergy + (nextLevel - 1) * 45;
  col.sfx('UI_Click_clk');
  col.vfx('ef_UI_zdl', { value: `Linh Khí ${nextEnergy}` });

  return {
    state: {
      ...state,
      currencies: {
        ...state.currencies,
        linhThach: state.currencies.linhThach - cost,
      },
      house: {
        ...state.house,
        energyLevel: nextLevel,
        houseEnergy: nextEnergy,
      },
    },
    events: col.events,
    ok: true,
    message: `Tụ Linh Trận đạt cấp ${nextLevel} (Linh Khí ${nextEnergy}).`,
  };
}
