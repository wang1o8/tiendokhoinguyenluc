import { INITIAL_MARKET_DEALS, TEMPLE_STAGES, getItemInfo } from '../data/items';
import { CALC_CONSTANTS } from '../data/realms';
import type {
  CultivationPath,
  GameState,
  GardenPlot,
  Gender,
  InventoryItem,
  OfflineRewardSummary,
} from '../types/game';
import { buildTempleEnemy } from './combat';
import { addItemToInventory, tickGarden } from './crafting';
import type { EngineActionResult } from './cultivation';
import { createEventCollector } from './eventBus';
import { computeDerivedStats } from './formulas';
import { normalizeSeed, pickOne } from './rng';

export const SAVE_STORAGE_KEY = 'nhat_niem_tieu_dao_save_v1';

function createInitialGardenPlots(): GardenPlot[] {
  return Array.from({ length: 6 }, (_, index) => ({
    index,
    unlocked: index < 4,
    seedId: null,
    plantedAt: null,
    durationMs: 0,
    acceleratedMs: 0,
    ready: false,
  }));
}

function createStarterInventory(): InventoryItem[] {
  let inv: InventoryItem[] = [];
  inv = addItemToInventory(inv, 64901, 3);
  inv = addItemToInventory(inv, 62097, 6);
  inv = addItemToInventory(inv, 62092, 5);
  inv = addItemToInventory(inv, 62093, 5);
  inv = addItemToInventory(inv, 62094, 5);
  inv = addItemToInventory(inv, 63801, 3);
  inv = addItemToInventory(inv, 62400, 1);
  inv = addItemToInventory(inv, 68504, 5);
  return inv;
}

export function createInitialGameState(
  daoName: string,
  gender: Gender,
  primaryPath: CultivationPath,
  nowMs: number,
  seed = 20261228,
): GameState {
  const baseState: GameState = {
    version: 1,
    created: true,
    daoName: daoName.trim() || 'Vô Danh Đạo Hữu',
    gender,
    rngSeed: normalizeSeed(seed),
    cultivation: {
      primaryPath,
      dualPathUnlocked: false,
      ascended: false,
      ti: {
        level: 1,
        subLayer: 0,
        exp: 0,
        failStreak: 0,
        punishUntil: 0,
        breakthroughPillsQueued: 0,
        totalBreakthroughs: 0,
      },
      fa: {
        level: 1,
        subLayer: 0,
        exp: 0,
        failStreak: 0,
        punishUntil: 0,
        breakthroughPillsQueued: 0,
        totalBreakthroughs: 0,
      },
      daoNien: 1,
      daoNienProgressMs: 0,
      yunqiCount: 0,
      lastYunqiAt: 0,
      lastYunqiMult: 1,
      bonusPhysique: 0,
      bonusPsyche: 0,
      bonusAgility: 0,
    },
    house: {
      energyLevel: 1,
      houseEnergy: CALC_CONSTANTS.defaultHouseEnergy,
      absorbPct: 100,
      plots: createInitialGardenPlots(),
    },
    currencies: {
      linhThach: 500,
      coDuyen: 100,
      thienCoThach: 10,
      suVuLenh: 2,
      congPhapDiem: 60,
      yeuQuyetCongPhap: 1,
      sectContribution: 0,
    },
    skills: {
      learnedSkills: {
        1000: 1,
        1001: 1,
      },
      equippedLoadout: [1001, 1000, null, null, null, null],
      innerSkills: {},
    },
    craft: {
      alchemyLevel: 1,
      alchemyExp: 0,
      forgeLevel: 1,
      forgeExp: 0,
      totalPillsCrafted: 0,
      totalItemsForged: 0,
    },
    inventory: createStarterInventory(),
    equipped: {
      weapon: null,
      armor: null,
      accessory: null,
      fabao: [null, null, null, null, null, null],
    },
    pets: {
      owned: {},
      activePetId: null,
    },
    relics: {
      owned: {},
      equipped: [null, null, null],
    },
    world: {
      currentStageId: 10001,
      unlockedStageIds: [10001],
      clearedStageIds: [],
      towerHighestFloor: 0,
      towerCurrentFloor: 1,
      towerSweptToday: false,
    },
    sect: {
      sectLevel: 1,
      sectExp: 0,
      dailyDonations: 0,
      boughtShopIds: [],
    },
    market: {
      deals: INITIAL_MARKET_DEALS.map((d) => ({ ...d })),
      refreshCount: 0,
      lastRefreshAt: nowMs,
    },
    quests: {
      cultivateTicks: 0,
      yunqiUsed: 0,
      pillsCrafted: 0,
      itemsForged: 0,
      enemiesSlain: 0,
      herbsHarvested: 0,
      claimedIds: [],
    },
    combat: {
      mode: 'temple',
      stageId: 10001,
      towerFloor: 1,
      inBossFight: false,
      autoSkill: true,
      enemy: buildTempleEnemy(10001, false),
      playerHp: 100,
      playerMaxHp: 100,
      playerMp: 33,
      playerMaxMp: 33,
      playerShield: 0,
      skillCooldowns: {},
      manualOpReadyAt: 0,
      drugReadyAt: 0,
      petAttackTimerMs: 3000,
      battleStatus: 'fighting',
      killCount: 0,
      dropsEarned: {},
      linhThachEarned: 0,
      combatLog: ['Bước vào Dã Lang Cốc rèn luyện...'],
    },
    tribulation: null,
    pendingOffline: null,
    settings: {
      muted: false,
      bgmVolume: 0.45,
      sfxVolume: 0.7,
    },
    createdAt: nowMs,
    lastTickAt: nowMs,
    virtualClockOffsetMs: 0,
  };

  const derived = computeDerivedStats(baseState, nowMs);
  return {
    ...baseState,
    combat: {
      ...baseState.combat,
      playerHp: derived.hp_max,
      playerMaxHp: derived.hp_max,
      playerMp: derived.mp_max,
      playerMaxMp: derived.mp_max,
    },
  };
}

export function createUncreatedDraftState(nowMs: number): GameState {
  const draft = createInitialGameState('Thanh Vân Đạo Hữu', 'male', 'ti', nowMs);
  return {
    ...draft,
    created: false,
  };
}

export function applyOfflineDelta(state: GameState, nowMs: number): GameState {
  if (!state.created) return state;

  const gardenSynced = tickGarden(state, nowMs);
  if (!Number.isFinite(gardenSynced.lastTickAt) || !Number.isFinite(nowMs)) {
    return {
      ...gardenSynced,
      lastTickAt: Number.isFinite(nowMs) ? nowMs : gardenSynced.createdAt,
      pendingOffline: null,
    };
  }
  const rawDtSec = Math.floor((nowMs - gardenSynced.lastTickAt) / 1000);
  const dtSec = Math.max(0, Math.min(CALC_CONSTANTS.maxOfflineSeconds, rawDtSec));

  if (dtSec < 30) {
    return {
      ...gardenSynced,
      lastTickAt: nowMs,
    };
  }

  const derived = computeDerivedStats(gardenSynced, nowMs);
  const primary = gardenSynced.cultivation.primaryPath;
  const tiExp =
    primary === 'ti' || gardenSynced.cultivation.dualPathUnlocked
      ? Math.floor(derived.ti_exp_per_sec * dtSec)
      : 0;
  const faExp =
    primary === 'fa' || gardenSynced.cultivation.dualPathUnlocked
      ? Math.floor(derived.fa_exp_per_sec * dtSec)
      : 0;

  const daoNienGained = Math.floor(dtSec / CALC_CONSTANTS.taoAgeSeconds);
  const templeCycles = Math.floor(dtSec / CALC_CONSTANTS.templeOfflineCycleSec);
  const stage =
    TEMPLE_STAGES.find((s) => s.id === gardenSynced.world.currentStageId) ?? TEMPLE_STAGES[0];

  const linhThach = templeCycles * stage.linhThachPerKill;
  const minOrbs = CALC_CONSTANTS.offlineExpPointNum[0];
  const maxOrbs = CALC_CONSTANTS.offlineExpPointNum[1];
  const orbsCount = Math.max(
    minOrbs,
    Math.min(
      maxOrbs,
      minOrbs + Math.floor((dtSec / CALC_CONSTANTS.maxOfflineSeconds) * (maxOrbs - minOrbs)),
    ),
  );

  let seed = gardenSynced.rngSeed;
  const dropCounts: Record<number, number> = {};
  const rollCycles = Math.min(templeCycles, 60);
  const scaleFactor = rollCycles > 0 ? templeCycles / rollCycles : 0;

  for (let i = 0; i < rollCycles; i++) {
    const picked = pickOne(seed, stage.drops);
    seed = picked.nextSeed;
    dropCounts[picked.value] = (dropCounts[picked.value] ?? 0) + 1;
  }

  const drops = Object.entries(dropCounts).map(([idStr, count]) => {
    const itemId = Number(idStr);
    const info = getItemInfo(itemId);
    return {
      itemId,
      name: info.name,
      quality: info.quality,
      quantity: Math.max(1, Math.round(count * scaleFactor)),
    };
  });

  const existing = gardenSynced.pendingOffline;
  const summary: OfflineRewardSummary = existing
    ? {
        dtSec: Math.min(CALC_CONSTANTS.maxOfflineSeconds, existing.dtSec + dtSec),
        orbsCount: Math.min(maxOrbs, Math.max(existing.orbsCount, orbsCount)),
        claimedOrbs: existing.claimedOrbs,
        tiExp: existing.tiExp + tiExp,
        faExp: existing.faExp + faExp,
        linhThach: existing.linhThach + linhThach,
        daoNienGained: existing.daoNienGained + daoNienGained,
        templeCycles: existing.templeCycles + templeCycles,
        drops: existing.drops.length > 0 ? existing.drops : drops,
      }
    : {
        dtSec,
        orbsCount,
        claimedOrbs: 0,
        tiExp,
        faExp,
        linhThach,
        daoNienGained,
        templeCycles,
        drops,
      };

  return {
    ...gardenSynced,
    rngSeed: seed,
    pendingOffline: summary,
    lastTickAt: nowMs,
  };
}

export function claimOfflineOrbs(
  state: GameState,
  orbsToClaim: number,
  nowMs: number,
): EngineActionResult {
  const pending = state.pendingOffline;
  if (!pending) {
    return { state, events: [], ok: false, message: 'Không có phần thưởng Treo Máy.' };
  }

  const remaining = Math.max(0, pending.orbsCount - pending.claimedOrbs);
  if (remaining <= 0) {
    return {
      state: { ...state, pendingOffline: null },
      events: [],
      ok: true,
    };
  }

  const count = Math.min(remaining, Math.max(1, Math.floor(orbsToClaim)));
  const newClaimed = pending.claimedOrbs + count;
  const isFinal = newClaimed >= pending.orbsCount;

  // Exact integer partition across orbs so total claimed === pending total
  const prevRatio = pending.claimedOrbs / pending.orbsCount;
  const nextRatio = newClaimed / pending.orbsCount;

  const tiGain =
    Math.floor(pending.tiExp * nextRatio) - Math.floor(pending.tiExp * prevRatio);
  const faGain =
    Math.floor(pending.faExp * nextRatio) - Math.floor(pending.faExp * prevRatio);
  const ltGain =
    Math.floor(pending.linhThach * nextRatio) - Math.floor(pending.linhThach * prevRatio);
  const daoNienGain =
    Math.floor(pending.daoNienGained * nextRatio) - Math.floor(pending.daoNienGained * prevRatio);

  let nextInv = [...state.inventory];
  if (isFinal) {
    for (const d of pending.drops) {
      nextInv = addItemToInventory(nextInv, d.itemId, d.quantity);
    }
  }

  const col = createEventCollector(nowMs);
  const sfxIndex = Math.min(8, Math.max(1, newClaimed % 8 || 8));
  col.sfx(`UI_RewardOfflineExp_0${sfxIndex}`);
  if (isFinal) {
    col.sfx('UI_RewardBig_Pop');
  }
  col.vfx('ef_UI_get_reward', { value: `+${tiGain + faGain} Tu Vi` });
  col.progression('offline_claim', {
    claimedOrbs: count,
    totalClaimed: newClaimed,
    orbsCount: pending.orbsCount,
    tiGain,
    faGain,
    ltGain,
    isFinal,
  });

  return {
    state: {
      ...state,
      cultivation: {
        ...state.cultivation,
        daoNien: state.cultivation.daoNien + daoNienGain,
        ti: {
          ...state.cultivation.ti,
          exp: state.cultivation.ti.exp + tiGain,
        },
        fa: {
          ...state.cultivation.fa,
          exp: state.cultivation.fa.exp + faGain,
        },
      },
      currencies: {
        ...state.currencies,
        linhThach: state.currencies.linhThach + ltGain,
      },
      inventory: nextInv,
      pendingOffline: isFinal
        ? null
        : {
            ...pending,
            claimedOrbs: newClaimed,
          },
    },
    events: col.events,
    ok: true,
    message: isFinal
      ? 'Đã nhận toàn bộ thu hoạch Ngoại Tuyến!'
      : `Thu thập linh khí cầu (${newClaimed}/${pending.orbsCount}).`,
  };
}

export function serializeGameState(state: GameState): string {
  return JSON.stringify(state);
}

export function deserializeGameState(raw: string): GameState | null {
  try {
    const parsed = JSON.parse(raw) as Partial<GameState>;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return null;
    }
    if (parsed.version !== 1 || typeof parsed.created !== 'boolean') {
      return null;
    }
    if (
      !parsed.cultivation ||
      !parsed.cultivation.ti ||
      !parsed.cultivation.fa ||
      typeof parsed.cultivation.ti.level !== 'number' ||
      !Number.isFinite(parsed.cultivation.ti.level) ||
      typeof parsed.cultivation.ti.exp !== 'number' ||
      !Number.isFinite(parsed.cultivation.ti.exp) ||
      typeof parsed.cultivation.fa.level !== 'number' ||
      !Number.isFinite(parsed.cultivation.fa.level) ||
      typeof parsed.cultivation.fa.exp !== 'number' ||
      !Number.isFinite(parsed.cultivation.fa.exp)
    ) {
      return null;
    }
    if (
      !parsed.currencies ||
      typeof parsed.currencies.linhThach !== 'number' ||
      !Number.isFinite(parsed.currencies.linhThach)
    ) {
      return null;
    }
    if (
      !parsed.house ||
      !Array.isArray(parsed.house.plots) ||
      !Array.isArray(parsed.inventory) ||
      !parsed.skills ||
      !Array.isArray(parsed.skills.equippedLoadout) ||
      !parsed.equipped ||
      !Array.isArray(parsed.equipped.fabao) ||
      !parsed.world ||
      typeof parsed.world.currentStageId !== 'number' ||
      !parsed.combat ||
      typeof parsed.combat.stageId !== 'number' ||
      typeof parsed.lastTickAt !== 'number' ||
      !Number.isFinite(parsed.lastTickAt)
    ) {
      return null;
    }
    return parsed as GameState;
  } catch {
    return null;
  }
}

export function saveGameState(state: GameState, storageKey = SAVE_STORAGE_KEY): boolean {
  try {
    if (typeof localStorage === 'undefined') return false;
    localStorage.setItem(storageKey, serializeGameState(state));
    return true;
  } catch {
    return false;
  }
}

export function loadGameState(
  nowMs: number,
  storageKey = SAVE_STORAGE_KEY,
): GameState | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(storageKey);
    if (!raw) return null;
    const parsed = deserializeGameState(raw);
    if (!parsed) return null;
    const effectiveNow = nowMs + (parsed.virtualClockOffsetMs ?? 0);
    return applyOfflineDelta(parsed, effectiveNow);
  } catch {
    return null;
  }
}

export function clearSavedGameState(storageKey = SAVE_STORAGE_KEY): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(storageKey);
    }
  } catch {
    // ignore storage errors
  }
}
