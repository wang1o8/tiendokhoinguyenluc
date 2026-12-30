import { useSyncExternalStore } from 'react';
import { TEMPLE_STAGES } from '../data/items';
import { CALC_CONSTANTS } from '../data/realms';
import type { GameEvent } from '../types/events';
import type {
  CultivationPath,
  DerivedStats,
  DongPhuSubTab,
  EquipSlotType,
  GameDebugApi,
  GameState,
  Gender,
  LichLuyenSubTab,
  MainTabId,
  NhanVatSubTab,
  TongMonSubTab,
} from '../types/game';
import {
  castManualSkill,
  challengeTowerFloor,
  enterTempleStage,
  setCombatAutoSkill,
  stepCombat,
  sweepTower,
  toggleBossFight,
  useCombatPill,
} from './combat';
import {
  craftAlchemy,
  dismantleInventoryItem,
  equipInventoryItem,
  forgeEquip,
  harvestPlot,
  plantSeed,
  sellInventoryItem,
  tickGarden,
  unequipSlot,
  unlockGardenPlot,
  useInventoryItem,
  waterPlot,
} from './crafting';
import {
  attemptBreakthrough,
  dismissTribulationModal,
  queueBreakthroughPill,
  resolveTribulation,
  stepTribulationStrike,
  tickCultivation,
  triggerYunqi,
  upgradeHouseEnergy,
  type EngineActionResult,
} from './cultivation';
import { GameEventBus, createEventCollector } from './eventBus';
import { computeDerivedStats } from './formulas';
import {
  acquireGubao,
  buyMarketDeal,
  buySectShopItem,
  claimQuest,
  donateSect,
  equipGubao,
  equipSkillToSlot,
  feedPet,
  learnOrUpgradeInnerSkill,
  learnOrUpgradeSkill,
  refreshMarket,
  setActivePet,
  unlockPet,
} from './progression';
import { normalizeSeed } from './rng';
import {
  applyOfflineDelta,
  claimOfflineOrbs,
  clearSavedGameState,
  createInitialGameState,
  createUncreatedDraftState,
  loadGameState,
  saveGameState,
} from './save';

export interface UiNavigationState {
  mainTab: MainTabId;
  dongPhuSub: DongPhuSubTab;
  nhanVatSub: NhanVatSubTab;
  lichLuyenSub: LichLuyenSubTab;
  tongMonSub: TongMonSubTab;
  combatPowerModalOpen: boolean;
  lastToast: { text: string; ok: boolean; ts: number } | null;
}

export interface StoreSnapshot {
  state: GameState;
  derived: DerivedStats;
  ui: UiNavigationState;
}

class GameStoreManager {
  readonly eventBus = new GameEventBus(250);
  private state: GameState;
  private ui: UiNavigationState;
  private snapshot: StoreSnapshot;
  private listeners = new Set<() => void>();
  private loopTimer: ReturnType<typeof setInterval> | null = null;
  private lastSaveWallMs = 0;

  constructor() {
    const wallNow = Date.now();
    const loaded = loadGameState(wallNow);
    this.state = loaded ?? createUncreatedDraftState(wallNow);
    this.ui = {
      mainTab: 'dong_phu',
      dongPhuSub: 'ashram',
      nhanVatSub: 'stats',
      lichLuyenSub: 'tower',
      tongMonSub: 'gang',
      combatPowerModalOpen: false,
      lastToast: null,
    };
    this.snapshot = {
      state: this.state,
      derived: computeDerivedStats(this.state, this.nowMs()),
      ui: this.ui,
    };
    this.installDebugHook();
  }

  nowMs(): number {
    return Date.now() + (this.state.virtualClockOffsetMs ?? 0);
  }

  getSnapshot = (): StoreSnapshot => {
    return this.snapshot;
  };

  getState = (): GameState => {
    return this.state;
  };

  getDerivedStats = (): DerivedStats => {
    return this.snapshot.derived;
  };

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  private commit(
    nextState: GameState,
    events: ReadonlyArray<GameEvent> = [],
    toast?: { text: string; ok: boolean } | null,
    persist = false,
  ): void {
    this.state = nextState;
    const now = this.nowMs();
    if (toast !== undefined) {
      this.ui = {
        ...this.ui,
        lastToast: toast ? { ...toast, ts: now } : null,
      };
    }
    this.snapshot = {
      state: this.state,
      derived: computeDerivedStats(this.state, now),
      ui: this.ui,
    };
    if (events.length > 0) {
      this.eventBus.emitAll(events);
    }
    if (persist && this.state.created) {
      saveGameState(this.state);
      this.lastSaveWallMs = Date.now();
    }
    for (const listener of this.listeners) {
      listener();
    }
  }

  private applyResult(res: EngineActionResult, persist = true): boolean {
    this.commit(
      res.state,
      res.events,
      res.message ? { text: res.message, ok: res.ok } : undefined,
      persist,
    );
    return res.ok;
  }

  startLoop(): void {
    if (this.loopTimer !== null || typeof window === 'undefined') return;
    this.loopTimer = setInterval(() => {
      this.tickLoop();
    }, 500);
  }

  stopLoop(): void {
    if (this.loopTimer !== null) {
      clearInterval(this.loopTimer);
      this.loopTimer = null;
    }
  }

  tickLoop(): void {
    if (!this.state.created) return;
    const now = this.nowMs();
    const dtMs = Math.max(0, Math.min(5000, now - this.state.lastTickAt));
    if (dtMs <= 0) return;

    const cultRes = tickCultivation(this.state, dtMs, now);
    let next = tickGarden(cultRes.state, now);
    const allEvents: GameEvent[] = [...cultRes.events];

    if (this.ui.mainTab === 'bi_canh' || this.state.combat.mode === 'tower') {
      const combatRes = stepCombat(next, dtMs, now);
      next = combatRes.state;
      allEvents.push(...combatRes.events);
    }

    const wallNow = Date.now();
    const shouldPersist = wallNow - this.lastSaveWallMs >= 5000;
    this.commit(next, allEvents, undefined, shouldPersist);
  }

  // --- Character Creation & Settings ---
  createCharacter(daoName: string, gender: Gender, primaryPath: CultivationPath): void {
    const now = this.nowMs();
    const initial = createInitialGameState(daoName, gender, primaryPath, now);
    const col = createEventCollector(now);
    col.sfx('UI_NameConfirm_fb');
    col.sfx('SFX_Cloud');
    col.vfx('ef_yun_open');
    col.bgm('BGM_PlayLogic');
    col.amb('Amb_dongfu_loop');
    col.anim('player', 'meditating');
    this.commit(initial, col.events, { text: `Chào mừng ${initial.daoName} bước vào tiên lộ!`, ok: true }, true);
  }

  resetGame(): void {
    clearSavedGameState();
    this.eventBus.clear();
    const wallNow = Date.now();
    const draft = createUncreatedDraftState(wallNow);
    const col = createEventCollector(wallNow);
    col.bgm('BGM_CharaCreate');
    this.ui = {
      mainTab: 'dong_phu',
      dongPhuSub: 'ashram',
      nhanVatSub: 'stats',
      lichLuyenSub: 'tower',
      tongMonSub: 'gang',
      combatPowerModalOpen: false,
      lastToast: null,
    };
    this.commit(draft, col.events, null, false);
  }

  saveNow(): void {
    if (this.state.created) {
      saveGameState(this.state);
      this.lastSaveWallMs = Date.now();
      const col = createEventCollector(this.nowMs());
      col.sfx('UI_Click_clk');
      this.commit(this.state, col.events, { text: 'Đã lưu tiến trình tu luyện.', ok: true }, false);
    }
  }

  /** Grants (or deducts) currencies earned from story choices. Never goes below zero. */
  applyStoryRewards(r: { linhThach?: number; coDuyen?: number; thienCoThach?: number; congPhapDiem?: number }): void {
    if (!this.state.created) return;
    const c = this.state.currencies;
    const add = (cur: number, d?: number) => Math.max(0, cur + (d ?? 0));
    this.commit(
      {
        ...this.state,
        currencies: {
          ...c,
          linhThach: add(c.linhThach, r.linhThach),
          coDuyen: add(c.coDuyen, r.coDuyen),
          thienCoThach: add(c.thienCoThach, r.thienCoThach),
          congPhapDiem: add(c.congPhapDiem, r.congPhapDiem),
        },
      },
      [],
      undefined,
      true,
    );
  }

  toggleMute(): void {
    const nextMuted = !this.state.settings.muted;
    this.commit(
      {
        ...this.state,
        settings: { ...this.state.settings, muted: nextMuted },
      },
      [],
      undefined,
      true,
    );
  }

  setAudioVolumes(bgmVolume: number, sfxVolume: number): void {
    this.commit(
      {
        ...this.state,
        settings: {
          ...this.state.settings,
          bgmVolume: Math.max(0, Math.min(1, bgmVolume)),
          sfxVolume: Math.max(0, Math.min(1, sfxVolume)),
        },
      },
      [],
      undefined,
      true,
    );
  }

  // --- Navigation & Audio/VFX Triggers ---
  setMainTab(tab: MainTabId): void {
    const now = this.nowMs();
    const col = createEventCollector(now);
    col.sfx('UI_HudDock_clk');
    col.vfx('ef_yun_open');

    if (tab === 'dong_phu') {
      col.bgm('BGM_PlayLogic');
      col.amb(
        this.ui.dongPhuSub === 'plant'
          ? 'Amb_Garden_loop'
          : this.ui.dongPhuSub === 'drug'
            ? 'Amb_liandan_loop'
            : 'Amb_dongfu_loop',
      );
    } else if (tab === 'bi_canh') {
      col.bgm(this.state.combat.inBossFight ? 'BGM_BattleBoss' : 'BGM_mijinLoop');
      col.amb('Amb_mijin_loop');
    } else if (tab === 'lich_luyen') {
      if (this.ui.lichLuyenSub === 'tower') {
        col.bgm('BGM_zhenyaota');
      } else {
        col.bgm('BGM_lingshou_Main');
        col.amb('Amb_lingshou_loop');
      }
    } else if (tab === 'tong_mon') {
      col.bgm('BGM_TownFirstEnter');
    }

    this.ui = { ...this.ui, mainTab: tab };
    this.commit(this.state, col.events);
  }

  setDongPhuSub(sub: DongPhuSubTab): void {
    const now = this.nowMs();
    const col = createEventCollector(now);
    col.sfx('UI_Facility_clk');
    if (sub === 'plant') col.amb('Amb_Garden_loop');
    else if (sub === 'drug') col.amb('Amb_liandan_loop');
    else col.amb('Amb_dongfu_loop');
    this.ui = { ...this.ui, dongPhuSub: sub };
    this.commit(this.state, col.events);
  }

  setNhanVatSub(sub: NhanVatSubTab): void {
    const col = createEventCollector(this.nowMs());
    col.sfx('UI_TagSwitch_clk');
    this.ui = { ...this.ui, nhanVatSub: sub };
    this.commit(this.state, col.events);
  }

  setLichLuyenSub(sub: LichLuyenSubTab): void {
    const col = createEventCollector(this.nowMs());
    col.sfx('UI_TagSwitch_clk');
    if (sub === 'tower') {
      col.bgm('BGM_zhenyaota');
    } else if (sub === 'pet') {
      col.bgm('BGM_lingshou_Main');
      col.amb('Amb_lingshou_loop');
    }
    this.ui = { ...this.ui, lichLuyenSub: sub };
    this.commit(this.state, col.events);
  }

  setTongMonSub(sub: TongMonSubTab): void {
    const col = createEventCollector(this.nowMs());
    col.sfx('UI_TagSwitch_clk');
    this.ui = { ...this.ui, tongMonSub: sub };
    this.commit(this.state, col.events);
  }

  setCombatPowerModalOpen(open: boolean): void {
    const col = createEventCollector(this.nowMs());
    col.sfx(open ? 'UI_PopNormal_fb' : 'UI_Cancel_clk');
    this.ui = { ...this.ui, combatPowerModalOpen: open };
    this.commit(this.state, col.events);
  }

  emitCue(event: GameEvent): void {
    this.eventBus.emit(event);
  }

  // --- Gameplay Actions ---
  triggerYunqi = (): boolean => this.applyResult(triggerYunqi(this.state, this.nowMs()));
  queueBreakthroughPill = (path: CultivationPath): boolean =>
    this.applyResult(queueBreakthroughPill(this.state, path, this.nowMs()));
  attemptBreakthrough = (path: CultivationPath): boolean =>
    this.applyResult(attemptBreakthrough(this.state, path, this.nowMs()));
  stepTribulationStrike = (): boolean =>
    this.applyResult(stepTribulationStrike(this.state, this.nowMs()));
  resolveTribulation = (): boolean =>
    this.applyResult(resolveTribulation(this.state, this.nowMs()));
  dismissTribulationModal = (): boolean =>
    this.applyResult(dismissTribulationModal(this.state, this.nowMs()));
  upgradeHouseEnergy = (): boolean =>
    this.applyResult(upgradeHouseEnergy(this.state, this.nowMs()));

  craftAlchemy = (recipeId: number): boolean =>
    this.applyResult(craftAlchemy(this.state, recipeId, this.nowMs()));
  forgeEquip = (recipeId: number): boolean =>
    this.applyResult(forgeEquip(this.state, recipeId, this.nowMs()));
  plantSeed = (plotIndex: number, seedId: number): boolean =>
    this.applyResult(plantSeed(this.state, plotIndex, seedId, this.nowMs()));
  waterPlot = (plotIndex: number): boolean =>
    this.applyResult(waterPlot(this.state, plotIndex, this.nowMs()));
  harvestPlot = (plotIndex: number): boolean =>
    this.applyResult(harvestPlot(this.state, plotIndex, this.nowMs()));
  unlockGardenPlot = (plotIndex: number): boolean =>
    this.applyResult(unlockGardenPlot(this.state, plotIndex, this.nowMs()));
  useInventoryItem = (uid: string): boolean =>
    this.applyResult(useInventoryItem(this.state, uid, this.nowMs()));
  equipInventoryItem = (uid: string, fabaoSlotIndex?: number): boolean =>
    this.applyResult(equipInventoryItem(this.state, uid, this.nowMs(), fabaoSlotIndex));
  unequipSlot = (slotType: EquipSlotType, fabaoIndex = 0): boolean =>
    this.applyResult(unequipSlot(this.state, slotType, this.nowMs(), fabaoIndex));
  sellInventoryItem = (uid: string, qty = 1): boolean =>
    this.applyResult(sellInventoryItem(this.state, uid, qty, this.nowMs()));
  dismantleInventoryItem = (uid: string): boolean =>
    this.applyResult(dismantleInventoryItem(this.state, uid, this.nowMs()));

  enterTempleStage = (stageId: number): boolean =>
    this.applyResult(enterTempleStage(this.state, stageId, this.nowMs()));
  toggleBossFight = (enableBoss: boolean): boolean =>
    this.applyResult(toggleBossFight(this.state, enableBoss, this.nowMs()));
  castManualSkill = (skillId: number): boolean =>
    this.applyResult(castManualSkill(this.state, skillId, this.nowMs()), false);
  useCombatPill = (): boolean =>
    this.applyResult(useCombatPill(this.state, this.nowMs()));
  setCombatAutoSkill = (autoSkill: boolean): void => {
    this.commit(setCombatAutoSkill(this.state, autoSkill), [], undefined, true);
  };
  challengeTowerFloor = (floor: number): boolean =>
    this.applyResult(challengeTowerFloor(this.state, floor, this.nowMs()));
  sweepTower = (): boolean => this.applyResult(sweepTower(this.state, this.nowMs()));

  learnOrUpgradeSkill = (skillId: number): boolean =>
    this.applyResult(learnOrUpgradeSkill(this.state, skillId, this.nowMs()));
  equipSkillToSlot = (skillId: number | null, slotIndex: number): boolean =>
    this.applyResult(equipSkillToSlot(this.state, skillId, slotIndex, this.nowMs()));
  learnOrUpgradeInnerSkill = (innerSkillId: number): boolean =>
    this.applyResult(learnOrUpgradeInnerSkill(this.state, innerSkillId, this.nowMs()));
  unlockPet = (petId: number): boolean =>
    this.applyResult(unlockPet(this.state, petId, this.nowMs()));
  feedPet = (petId: number, useStone: boolean): boolean =>
    this.applyResult(feedPet(this.state, petId, useStone, this.nowMs()));
  setActivePet = (petId: number | null): boolean =>
    this.applyResult(setActivePet(this.state, petId, this.nowMs()));
  acquireGubao = (gubaoId: number): boolean =>
    this.applyResult(acquireGubao(this.state, gubaoId, this.nowMs()));
  equipGubao = (gubaoId: number | null, slotIndex: number): boolean =>
    this.applyResult(equipGubao(this.state, gubaoId, slotIndex, this.nowMs()));
  donateSect = (mode: 'lt' | 'cd'): boolean =>
    this.applyResult(donateSect(this.state, mode, this.nowMs()));
  buySectShopItem = (shopItemId: number): boolean =>
    this.applyResult(buySectShopItem(this.state, shopItemId, this.nowMs()));
  refreshMarket = (): boolean => this.applyResult(refreshMarket(this.state, this.nowMs()));
  buyMarketDeal = (dealId: string): boolean =>
    this.applyResult(buyMarketDeal(this.state, dealId, this.nowMs()));
  claimQuest = (questId: string): boolean =>
    this.applyResult(claimQuest(this.state, questId, this.nowMs()));
  claimOfflineOrbs = (orbsToClaim: number): boolean =>
    this.applyResult(claimOfflineOrbs(this.state, orbsToClaim, this.nowMs()));

  // --- Deterministic Debug Hook ---
  advanceTimeMs = (ms: number): void => {
    if (ms <= 0) return;
    const nextOffset = (this.state.virtualClockOffsetMs ?? 0) + ms;
    const nextNow = Date.now() + nextOffset;
    let nextState: GameState = {
      ...this.state,
      virtualClockOffsetMs: nextOffset,
    };
    const allEvents: GameEvent[] = [];

    if (!nextState.created) {
      this.commit(nextState);
      return;
    }

    if (ms >= 600_000) {
      // Large time jump (>= 10 min): compute offline catch-up so OfflineRewardModal activates cleanly
      nextState = applyOfflineDelta(nextState, nextNow);
    } else {
      const steps = Math.min(40, Math.max(1, Math.ceil(ms / 1000)));
      const chunkMs = ms / steps;
      const startNow = nextNow - ms;
      for (let i = 1; i <= steps; i++) {
        const stepNow = Math.round(startNow + chunkMs * i);
        const cultRes = tickCultivation(nextState, chunkMs, stepNow);
        nextState = tickGarden(cultRes.state, stepNow);
        allEvents.push(...cultRes.events);
        if (nextState.combat.battleStatus === 'fighting' && nextState.combat.enemy) {
          const combatRes = stepCombat(nextState, chunkMs, stepNow);
          nextState = combatRes.state;
          allEvents.push(...combatRes.events);
        }
      }
    }

    this.commit(nextState, allEvents, undefined, true);
  };

  setSeed = (seed: number): void => {
    this.commit({ ...this.state, rngSeed: normalizeSeed(seed) }, [], undefined, true);
  };

  forceEnemyHp = (hp: number): void => {
    if (!this.state.combat.enemy) return;
    this.commit(
      {
        ...this.state,
        combat: {
          ...this.state.combat,
          enemy: {
            ...this.state.combat.enemy,
            hp: Math.max(0, Math.floor(hp)),
          },
        },
      },
      [],
      undefined,
      true,
    );
  };

  setRealmForTest = (path: CultivationPath, level: number, subLayer = 0): void => {
    const clampedLv = Math.max(1, Math.min(35, Math.floor(level)));
    const dualUnlocked =
      this.state.cultivation.dualPathUnlocked ||
      clampedLv >= CALC_CONSTANTS.unlockOtherAshramLevel;
    const unlockedStageIds = TEMPLE_STAGES.filter((s) => s.reqLevel <= clampedLv).map((s) => s.id);
    const nextPre: GameState = {
      ...this.state,
      cultivation: {
        ...this.state.cultivation,
        dualPathUnlocked: dualUnlocked,
        [path]: {
          ...this.state.cultivation[path],
          level: clampedLv,
          subLayer,
          exp: 0,
          failStreak: 0,
          punishUntil: 0,
        },
      },
      world: {
        ...this.state.world,
        unlockedStageIds: Array.from(
          new Set([...this.state.world.unlockedStageIds, ...unlockedStageIds]),
        ),
      },
    };
    const derived = computeDerivedStats(nextPre, this.nowMs());
    this.commit(
      {
        ...nextPre,
        combat: {
          ...nextPre.combat,
          playerHp: derived.hp_max,
          playerMaxHp: derived.hp_max,
          playerMp: derived.mp_max,
          playerMaxMp: derived.mp_max,
        },
      },
      [],
      undefined,
      true,
    );
  };

  private installDebugHook(): void {
    if (typeof window === 'undefined') return;
    const debugApi: GameDebugApi = {
      events: this.eventBus.getBufferRef(),
      getState: this.getState,
      getDerivedStats: this.getDerivedStats,
      getEvents: () => this.eventBus.getEvents(),
      clearEvents: () => this.eventBus.clear(),
      advanceTimeMs: this.advanceTimeMs,
      setSeed: this.setSeed,
      forceEnemyHp: this.forceEnemyHp,
      setRealmForTest: this.setRealmForTest,
      getLastAnim: () => this.eventBus.getLastAnim(),
    };
    window.__GAME_DEBUG__ = debugApi;
  }
}

export const gameStore = new GameStoreManager();

export function useGameStore(): StoreSnapshot & { store: GameStoreManager } {
  const snap = useSyncExternalStore(
    gameStore.subscribe,
    gameStore.getSnapshot,
    gameStore.getSnapshot,
  );
  return {
    ...snap,
    store: gameStore,
  };
}
