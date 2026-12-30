import { beforeEach, describe, expect, it } from 'vitest';
import { CALC_CONSTANTS } from '../../src/data/realms';
import { countInventoryItem, plantSeed } from '../../src/engine/crafting';
import {
  SAVE_STORAGE_KEY,
  applyOfflineDelta,
  claimOfflineOrbs,
  clearSavedGameState,
  createInitialGameState,
  deserializeGameState,
  loadGameState,
  saveGameState,
  serializeGameState,
} from '../../src/engine/save';

describe('Offline Delta Catch-up (applyOfflineDelta & claimOfflineOrbs)', () => {
  it('computes deterministic offline delta clamped to [0, 86400], 15s Đạo Niên, 60s Bí Cảnh cycles, herb growth, and 5..40 orbs', () => {
    const t0 = 10_000_000;
    let state = createInitialGameState('Ẩn Sĩ', 'male', 'ti', t0);
    // Plant a 30s Thanh Linh Thảo seed before going offline
    state = plantSeed(state, 0, 64901, t0).state;

    // 1. Short offline (< 30s): syncs lastTickAt, no pendingOffline modal
    const shortRes = applyOfflineDelta(state, t0 + 20_000);
    expect(shortRes.pendingOffline).toBeNull();
    expect(shortRes.house.plots[0].ready).toBe(false);

    // 2. 4 hours (14,400s) offline: herb ready, 960 Đạo Niên, 240 Bí Cảnh cycles
    const fourHoursMs = 4 * 3600 * 1000;
    const midRes = applyOfflineDelta(state, t0 + fourHoursMs);
    expect(midRes.house.plots[0].ready).toBe(true);
    expect(midRes.pendingOffline).not.toBeNull();
    const pMid = midRes.pendingOffline!;
    expect(pMid.dtSec).toBe(14_400);
    expect(pMid.daoNienGained).toBe(Math.floor(14_400 / 15)); // 960
    expect(pMid.templeCycles).toBe(Math.floor(14_400 / 60)); // 240
    expect(pMid.linhThach).toBe(240 * 25); // Stage 10001: 25 LT/kill
    expect(pMid.tiExp).toBe(2 * 14_400); // 2 exp/s * 14400s
    expect(pMid.faExp).toBe(0);
    expect(pMid.orbsCount).toBeGreaterThanOrEqual(5);
    expect(pMid.orbsCount).toBeLessThanOrEqual(40);
    expect(pMid.drops.length).toBeGreaterThan(0);

    // 3. 48 hours (172,800s) offline: clamped at maxOfflineSeconds = 86,400s and 40 orbs
    const twoDaysMs = 48 * 3600 * 1000;
    const clampedRes = applyOfflineDelta(state, t0 + twoDaysMs);
    const pMax = clampedRes.pendingOffline!;
    expect(pMax.dtSec).toBe(CALC_CONSTANTS.maxOfflineSeconds);
    expect(pMax.dtSec).toBe(86_400);
    expect(pMax.daoNienGained).toBe(86_400 / 15);
    expect(pMax.templeCycles).toBe(86_400 / 60);
    expect(pMax.orbsCount).toBe(40);

    // 4. Short >= 30s offline: minimum 5 orbs
    const minOffline = applyOfflineDelta(state, t0 + 60_000);
    expect(minOffline.pendingOffline?.orbsCount).toBe(5);
  });

  it('partitions offline rewards across orb claims without rounding loss and grants drops on final orb', () => {
    const t0 = 20_000_000;
    let state = createInitialGameState('Luyện Khí Sư', 'female', 'fa', t0);
    state.cultivation.dualPathUnlocked = true;
    state.cultivation.ti.level = 15;
    state.cultivation.fa.level = 15;

    const offlineState = applyOfflineDelta(state, t0 + 3600 * 1000); // 1 hour
    const summary = offlineState.pendingOffline!;
    expect(summary.tiExp).toBeGreaterThan(0);
    expect(summary.faExp).toBeGreaterThan(0);

    const startTiExp = offlineState.cultivation.ti.exp;
    const startFaExp = offlineState.cultivation.fa.exp;
    const startLt = offlineState.currencies.linhThach;
    const startDaoNien = offlineState.cultivation.daoNien;

    // Claim 1 orb at a time until all orbs are claimed
    let cur = offlineState;
    let sawBigPop = false;
    for (let i = 0; i < summary.orbsCount; i++) {
      const res = claimOfflineOrbs(cur, 1, t0 + 3600 * 1000 + i * 100);
      expect(res.ok).toBe(true);
      expect(
        res.events.some((e) => e.type === 'SFX' && e.cue.startsWith('UI_RewardOfflineExp_0')),
      ).toBe(true);
      if (res.events.some((e) => e.type === 'SFX' && e.cue === 'UI_RewardBig_Pop')) {
        sawBigPop = true;
      }
      cur = res.state;
    }

    expect(sawBigPop).toBe(true);
    expect(cur.pendingOffline).toBeNull();
    expect(cur.cultivation.ti.exp - startTiExp).toBe(summary.tiExp);
    expect(cur.cultivation.fa.exp - startFaExp).toBe(summary.faExp);
    expect(cur.currencies.linhThach - startLt).toBe(summary.linhThach);
    expect(cur.cultivation.daoNien - startDaoNien).toBe(summary.daoNienGained);

    for (const drop of summary.drops) {
      const beforeCount = countInventoryItem(offlineState.inventory, drop.itemId);
      const afterCount = countInventoryItem(cur.inventory, drop.itemId);
      expect(afterCount - beforeCount).toBe(drop.quantity);
    }
  });
});

describe('Save & Load Persistence Round-Trip', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('round-trips GameState cleanly through serializeGameState / deserializeGameState and localStorage', () => {
    const t0 = 30_000_000;
    const initial = createInitialGameState('Thanh Vân Tử', 'male', 'ti', t0, 987654);
    initial.currencies.linhThach = 12345;
    initial.cultivation.ti.level = 8;
    initial.world.clearedStageIds = [10001, 10002];

    const json = serializeGameState(initial);
    const parsed = deserializeGameState(json);
    expect(parsed).toEqual(initial);
    expect(deserializeGameState('not valid json')).toBeNull();
    expect(deserializeGameState(JSON.stringify({ version: 99 }))).toBeNull();

    const saved = saveGameState(initial, SAVE_STORAGE_KEY);
    expect(saved).toBe(true);

    // Immediate load at same timestamp preserves state identically
    const loadedImmediate = loadGameState(t0, SAVE_STORAGE_KEY);
    expect(loadedImmediate).not.toBeNull();
    expect(loadedImmediate!.daoName).toBe('Thanh Vân Tử');
    expect(loadedImmediate!.currencies.linhThach).toBe(12345);
    expect(loadedImmediate!.cultivation.ti.level).toBe(8);
    expect(loadedImmediate!.world.clearedStageIds).toEqual([10001, 10002]);
    expect(loadedImmediate!.pendingOffline).toBeNull();

    // Load 2 hours later triggers deterministic offline catch-up
    const loadedLater = loadGameState(t0 + 2 * 3600 * 1000, SAVE_STORAGE_KEY);
    expect(loadedLater).not.toBeNull();
    expect(loadedLater!.pendingOffline).not.toBeNull();
    expect(loadedLater!.pendingOffline!.dtSec).toBe(7200);

    // Clearing save removes it
    clearSavedGameState(SAVE_STORAGE_KEY);
    expect(loadGameState(t0, SAVE_STORAGE_KEY)).toBeNull();
  });
});
