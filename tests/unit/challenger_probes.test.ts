import { beforeEach, describe, expect, it } from 'vitest';
import {
  ALCHEMY_RECIPES,
  FORGE_RECIPES,
  TEMPLE_STAGES,
  getTowerFloorConfig,
} from '../../src/data/items';
import {
  CALC_CONSTANTS,
  DUJIE_ATTACK_LIST,
  REALM_STAGES,
  STD_BASE_LEVEL_ATTRIBS,
  STD_LEVEL_CALC,
  getSubLayerExpRequired,
  getSubLayerNeedDrugPower,
} from '../../src/data/realms';
import { GUBAO_CATALOG } from '../../src/data/skills';
import {
  challengeTowerFloor,
  enterTempleStage,
  stepCombat,
  toggleBossFight,
} from '../../src/engine/combat';
import {
  addItemToInventory,
  countInventoryItem,
  craftAlchemy,
  dismantleInventoryItem,
  equipInventoryItem,
  forgeEquip,
  sellInventoryItem,
  unequipSlot,
} from '../../src/engine/crafting';
import {
  attemptBreakthrough,
  queueBreakthroughPill,
  resolveTribulation,
  startTribulation,
  stepTribulationStrike,
  tickCultivation,
} from '../../src/engine/cultivation';
import { GameEventBus } from '../../src/engine/eventBus';
import {
  calcBreakthroughChance,
  calcDujieBaseDamage,
  calcDujieStrikeDamage,
  computeDerivedStats,
} from '../../src/engine/formulas';
import { acquireGubao, equipGubao } from '../../src/engine/progression';
import { rollPercent } from '../../src/engine/rng';
import {
  SAVE_STORAGE_KEY,
  applyOfflineDelta,
  createInitialGameState,
  deserializeGameState,
  loadGameState,
} from '../../src/engine/save';
import type { GameState } from '../../src/types/game';

function findSeedForRoll(targetSuccess: boolean, chancePct: number): number {
  for (let seed = 1; seed < 100_000; seed++) {
    const { value } = rollPercent(seed, chancePct);
    if (value === targetSuccess) return seed;
  }
  throw new Error(`No seed found for target=${targetSuccess} chancePct=${chancePct}`);
}

describe('Probe 1: Stage 6–10 Breakthroughs, Lv 33–35 Rates & Phi Thăng', () => {
  it('validates Stage 6–10 breakthrough chance tables, Stage 10 rates=[1,0,0], pill caps & pity guarantees', () => {
    // Stage 10: Lv 33 -> base 1%, add 2%, max 15%, pity 4
    const lv33Base = calcBreakthroughChance('ti', 33, 0, 0);
    expect(lv33Base.stage).toBe(10);
    expect(lv33Base.baseRate).toBe(1);
    expect(lv33Base.addRate).toBe(2);
    expect(lv33Base.maxRate).toBe(15);
    expect(lv33Base.pityCap).toBe(4);
    expect(lv33Base.chancePct).toBe(1);
    expect(lv33Base.punishSec).toBe(120_000);

    // Stage 10: Lv 34 -> base 0%, add 2%, max 10%, pity 4
    const lv34Zero = calcBreakthroughChance('fa', 34, 0, 0);
    expect(lv34Zero.baseRate).toBe(0);
    expect(lv34Zero.chancePct).toBe(0);
    const lv34Capped = calcBreakthroughChance('fa', 34, 0, 20);
    expect(lv34Capped.chancePct).toBe(10);
    const lv34Pity = calcBreakthroughChance('fa', 34, 4, 0);
    expect(lv34Pity.isPityGuaranteed).toBe(true);
    expect(lv34Pity.chancePct).toBe(100);

    // Stage 10: Lv 35 -> base 0%, add 1%, max 5%, pity 7
    const lv35Zero = calcBreakthroughChance('ti', 35, 0, 0);
    expect(lv35Zero.baseRate).toBe(0);
    expect(lv35Zero.addRate).toBe(1);
    expect(lv35Zero.maxRate).toBe(5);
    expect(lv35Zero.pityCap).toBe(7);
    const lv35Pity = calcBreakthroughChance('ti', 35, 7, 0);
    expect(lv35Pity.isPityGuaranteed).toBe(true);
    expect(lv35Pity.chancePct).toBe(100);
  });

  it('always fails Lv 34 breakthrough at 0% chance without pills until pityCap=4 forces 100% success', () => {
    const t0 = 1_000_000;
    let state = createInitialGameState('Độ Kiếp Tu', 'female', 'fa', t0);
    state.cultivation.dualPathUnlocked = true;
    state.cultivation.fa.level = 34;
    state.cultivation.fa.subLayer = 19;

    const req = getSubLayerExpRequired(34, 19);
    // 4 consecutive failures at 0% (even with seed=1)
    for (let streak = 0; streak < 4; streak++) {
      state = {
        ...state,
        rngSeed: 1 + streak,
        cultivation: {
          ...state.cultivation,
          fa: { ...state.cultivation.fa, exp: req },
        },
      };
      const fail = attemptBreakthrough(state, 'fa', t0 + streak * 1000);
      expect(fail.ok).toBe(false);
      expect(fail.state.cultivation.fa.level).toBe(34);
      expect(fail.state.cultivation.fa.failStreak).toBe(streak + 1);
      expect(fail.state.cultivation.fa.punishUntil).toBe(t0 + streak * 1000 + 120_000 * 1000);
      state = fail.state;
    }

    // 5th attempt (failStreak === 4 === pityCap): guaranteed breakthrough to Lv 35
    state = {
      ...state,
      rngSeed: findSeedForRoll(false, 99),
      cultivation: {
        ...state.cultivation,
        fa: { ...state.cultivation.fa, exp: req },
      },
    };
    const pityPass = attemptBreakthrough(state, 'fa', t0 + 10_000);
    expect(pityPass.ok).toBe(true);
    expect(pityPass.state.cultivation.fa.level).toBe(35);
    expect(pityPass.state.cultivation.fa.failStreak).toBe(0);
  });

  it('clamps fail punishment to 0s with orange Stage 10 pill and restores full speed at exact punishUntil boundary', () => {
    const t0 = 2_000_000;
    let state = createInitialGameState('Niết Bàn', 'male', 'ti', t0);
    state.cultivation.dualPathUnlocked = true;
    state.cultivation.ti.level = 33;
    state.cultivation.ti.subLayer = 19;
    state.cultivation.ti.exp = getSubLayerExpRequired(33, 19);
    state.inventory = addItemToInventory(state.inventory, 63259, 1);

    const queued = queueBreakthroughPill(state, 'ti', t0);
    expect(queued.ok).toBe(true);
    // 1% + 2% = 3%
    const failSeed = findSeedForRoll(false, 3);
    const failed = attemptBreakthrough({ ...queued.state, rngSeed: failSeed }, 'ti', t0);
    expect(failed.ok).toBe(false);
    // Orange pill reduces punish by 100% -> 0s -> punishUntil remains 0
    expect(failed.state.cultivation.ti.punishUntil).toBe(0);

    // Boundary check for nowMs < punishUntil vs nowMs === punishUntil
    const punishedState: GameState = {
      ...failed.state,
      cultivation: {
        ...failed.state.cultivation,
        ti: { ...failed.state.cultivation.ti, exp: 0, punishUntil: t0 + 10_000 },
      },
    };
    const fullRate = computeDerivedStats(punishedState, t0 + 10_000).ti_exp_per_sec;
    const halfRate = computeDerivedStats(punishedState, t0 + 9_999).ti_exp_per_sec;
    expect(halfRate).toBe(Math.floor(fullRate * 0.5));

    const tickAtBoundary = tickCultivation(punishedState, 1000, t0 + 10_000);
    expect(tickAtBoundary.state.cultivation.ti.exp).toBe(fullRate);
  });

  it('verifies Lv 24–35 sub-layer need_drug_power monotonicity and Phi Thăng post-ascension guard', () => {
    for (let lv = 24; lv <= 35; lv++) {
      expect(getSubLayerNeedDrugPower(lv, 0)).toBe(1);
      expect(getSubLayerNeedDrugPower(lv, 1)).toBe(0);
      expect(getSubLayerNeedDrugPower(lv, 2)).toBe(0);
      let prev = 0;
      for (let ceng = 3; ceng <= 20; ceng++) {
        const val = getSubLayerNeedDrugPower(lv, ceng);
        expect(val).toBeGreaterThan(prev);
        prev = val;
      }
    }

    // Post-ascension attemptBreakthrough is blocked cleanly
    const t0 = 3_000_000;
    const ascended = createInitialGameState('Tiên Đế', 'male', 'ti', t0);
    ascended.cultivation.ascended = true;
    ascended.cultivation.ti.level = 35;
    ascended.cultivation.ti.subLayer = 19;
    ascended.cultivation.ti.exp = getSubLayerExpRequired(35, 19);
    const blocked = attemptBreakthrough(ascended, 'ti', t0);
    expect(blocked.ok).toBe(false);
  });
});

describe('Probe 2: 9-Strike Độ Kiếp Edge Cases', () => {
  it('computes leijie_power across stages 1..10 for both ti and fa paths', () => {
    const stageEntryLevels = [1, 2, 12, 15, 18, 21, 24, 27, 30, 33];
    stageEntryLevels.forEach((lv, idx) => {
      const stage = REALM_STAGES[idx];
      const slc = STD_LEVEL_CALC[lv];
      const sba = STD_BASE_LEVEL_ATTRIBS[lv];
      expect(calcDujieBaseDamage('ti', lv, stage.stage)).toBeCloseTo(
        (slc.hp + sba.hlm) * stage.leijiePower,
        6,
      );
      expect(calcDujieBaseDamage('fa', lv, stage.stage)).toBeCloseTo(
        (slc.mp + sba.hlm) * stage.leijiePower,
        6,
      );
    });
  });

  it('handles zero-MP vs full-MP shield absorption, surviving strike 9 with 1 HP vs dying on strike 9', () => {
    const t0 = 4_000_000;
    // Compute exact total damage across strikes 1..8 and strike 9 for Lv 14 -> 15
    const base = calcDujieBaseDamage('ti', 14, 4);
    let strikes1To8Total = 0;
    for (let i = 0; i < 8; i++) {
      strikes1To8Total += calcDujieStrikeDamage(base, i);
    }
    const strike9Dmg = calcDujieStrikeDamage(base, 8);
    expect(DUJIE_ATTACK_LIST).toHaveLength(9);

    // Case A: Zero MP, exact HP = strikes1To8Total + strike9Dmg + 1 -> survives strike 9 with 1 HP!
    const baseState = createInitialGameState('Nhất Huyết', 'male', 'ti', t0);
    baseState.cultivation.ti.level = 14;
    baseState.cultivation.ti.subLayer = 3;
    baseState.cultivation.ti.exp = getSubLayerExpRequired(14, 3);

    const started = startTribulation(baseState, 'ti', t0).state;
    let surviveAt1Hp: GameState = {
      ...started,
      combat: {
        ...started.combat,
        playerHp: strikes1To8Total + strike9Dmg + 1,
        playerMaxHp: strikes1To8Total + strike9Dmg + 1,
        playerMp: 0,
        playerMaxMp: 0,
      },
    };

    for (let i = 0; i < 8; i++) {
      const res = stepTribulationStrike(surviveAt1Hp, t0 + (i + 1) * 500);
      expect(res.ok).toBe(true);
      expect(res.state.tribulation!.strikes[i].shieldAbsorbed).toBe(0);
      surviveAt1Hp = res.state;
    }
    expect(surviveAt1Hp.combat.playerHp).toBe(strike9Dmg + 1);

    const strike9Pass = stepTribulationStrike(surviveAt1Hp, t0 + 9 * 500);
    expect(strike9Pass.ok).toBe(true);
    expect(strike9Pass.state.tribulation?.status).toBe('passed');
    expect(strike9Pass.state.tribulation?.strikes[8].remainingHp).toBe(1);
    expect(strike9Pass.state.tribulation?.strikes[8].survived).toBe(true);
    expect(strike9Pass.state.cultivation.ti.level).toBe(15);

    // Case B: Zero MP, exact HP = strikes1To8Total + strike9Dmg -> dies on strike 9 (remainingHp = 0)!
    let dieOn9: GameState = {
      ...started,
      combat: {
        ...started.combat,
        playerHp: strikes1To8Total + strike9Dmg,
        playerMaxHp: strikes1To8Total + strike9Dmg,
        playerMp: 0,
        playerMaxMp: 0,
      },
    };
    for (let i = 0; i < 8; i++) {
      dieOn9 = stepTribulationStrike(dieOn9, t0 + (i + 1) * 500).state;
    }
    expect(dieOn9.combat.playerHp).toBe(strike9Dmg);
    const strike9Fail = stepTribulationStrike(dieOn9, t0 + 9 * 500);
    expect(strike9Fail.ok).toBe(false);
    expect(strike9Fail.state.tribulation?.status).toBe('failed');
    expect(strike9Fail.state.tribulation?.strikes[8].remainingHp).toBe(0);
    expect(strike9Fail.state.tribulation?.strikes[8].survived).toBe(false);
    expect(strike9Fail.state.cultivation.ti.level).toBe(14);

    // Case C: Full-MP shield absorption (1 HP + huge MP absorbs 100% of all 9 strikes via 0.5x MP shield)
    const totalAll9 = strikes1To8Total + strike9Dmg;
    const neededMp = Math.ceil(totalAll9 * 0.5) + 100;
    const mpTankStart: GameState = {
      ...started,
      combat: {
        ...started.combat,
        playerHp: 1,
        playerMaxHp: 1,
        playerMp: neededMp,
        playerMaxMp: neededMp,
      },
    };
    const mpTankRes = resolveTribulation(mpTankStart, t0 + 5000);
    expect(mpTankRes.ok).toBe(true);
    expect(mpTankRes.state.tribulation?.status).toBe('passed');
    mpTankRes.state.tribulation?.strikes.forEach((s) => {
      expect(s.hpDamage).toBe(0);
      expect(s.shieldAbsorbed).toBe(s.rawDamage);
    });
  });
});

describe('Probe 3: Trấn Yêu Tháp Clamping & Bí Cảnh 10001..10219 Unlock Gating', () => {
  it('clamps Trấn Yêu Tháp config and challenges across floors <=0, 1, 12, 1500, and >1500', () => {
    const fNeg = getTowerFloorConfig(-10);
    const f0 = getTowerFloorConfig(0);
    const f1 = getTowerFloorConfig(1);
    const f12 = getTowerFloorConfig(12);
    const f1500 = getTowerFloorConfig(1500);
    const fOver = getTowerFloorConfig(9999);

    expect(fNeg).toEqual(f1);
    expect(f0).toEqual(f1);
    expect(f1.floor).toBe(1);
    expect(f1.level).toBe(1);
    expect(f12.floor).toBe(12);
    expect(f12.level).toBe(2);
    expect(f1500.floor).toBe(1500);
    expect(f1500.level).toBe(35);
    expect(fOver).toEqual(f1500);

    // Clearing Floor 1500 clamps towerHighestFloor and towerCurrentFloor to 1500
    const t0 = 5_000_000;
    let state = createInitialGameState('Tháp Đế', 'male', 'ti', t0);
    state.cultivation.ti.level = 35;
    state.cultivation.bonusPhysique = 500_000_000; // One-shot floor 1500
    state.world.towerHighestFloor = 1499;

    // Clamped >1500 challenge targets 1500
    const ch = challengeTowerFloor(state, 2000, t0);
    expect(ch.ok).toBe(true);
    expect(ch.state.combat.towerFloor).toBe(1500);

    let cur = ch.state;
    for (let i = 0; i < 10 && cur.combat.battleStatus === 'fighting'; i++) {
      cur = stepCombat(cur, 1000, t0 + (i + 1) * 1000).state;
    }
    expect(cur.combat.battleStatus).toBe('victory');
    expect(cur.world.towerHighestFloor).toBe(1500);
    expect(cur.world.towerCurrentFloor).toBe(1500);
  });

  it('enforces level gating across all 16 Bí Cảnh stages 10001..10219 and unlocks next stage on Boss kill', () => {
    const t0 = 6_000_000;
    expect(TEMPLE_STAGES.map((s) => s.id)).toEqual([
      10001, 10002, 10003, 10004, 10005, 10008, 10010, 10011, 10112, 10113, 10114, 10215, 10216,
      10217, 10218, 10219,
    ]);

    for (const stage of TEMPLE_STAGES) {
      if (stage.reqLevel > 1) {
        const under = createInitialGameState('Thử Thách', 'male', 'ti', t0);
        under.cultivation.ti.level = stage.reqLevel - 1;
        expect(enterTempleStage(under, stage.id, t0).ok).toBe(false);
      }
      const exact = createInitialGameState('Thử Thách', 'male', 'ti', t0);
      exact.cultivation.ti.level = stage.reqLevel;
      const entered = enterTempleStage(exact, stage.id, t0);
      expect(entered.ok).toBe(true);
      expect(entered.state.combat.stageId).toBe(stage.id);
    }

    // Killing Boss of stage 10001 unlocks 10002 even at Lv 1
    let bossLv1 = createInitialGameState('Sát Thủ', 'male', 'ti', t0);
    bossLv1.cultivation.bonusPhysique = 1000;
    bossLv1 = toggleBossFight(bossLv1, true, t0).state;
    for (let i = 0; i < 15 && !bossLv1.world.clearedStageIds.includes(10001); i++) {
      bossLv1 = stepCombat(bossLv1, 1000, t0 + (i + 1) * 1000).state;
    }
    expect(bossLv1.world.unlockedStageIds).toContain(10002);
    expect(enterTempleStage(bossLv1, 10002, t0 + 20_000).ok).toBe(true);
  });
});

describe('Probe 4: Save/Load & Offline Robustness', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('rejects malformed JSON and version mismatches cleanly', () => {
    expect(deserializeGameState('')).toBeNull();
    expect(deserializeGameState('{broken')).toBeNull();
    expect(deserializeGameState('null')).toBeNull();
    expect(deserializeGameState('[]')).toBeNull();
    expect(deserializeGameState(JSON.stringify({ version: 0, cultivation: {}, currencies: {} }))).toBeNull();
    expect(deserializeGameState(JSON.stringify({ version: 2, cultivation: {}, currencies: {} }))).toBeNull();

    localStorage.setItem(SAVE_STORAGE_KEY, '{corrupt json!!!');
    expect(loadGameState(1_000_000, SAVE_STORAGE_KEY)).toBeNull();
  });

  it('handles 0s delta, future lastTickAt clock skew, negative lastTickAt, and >24h clamp', () => {
    const t0 = 100_000_000;
    const base = createInitialGameState('Thời Gian', 'female', 'fa', t0);

    // 0s delta -> no offline modal
    const zeroDelta = applyOfflineDelta(base, t0);
    expect(zeroDelta.pendingOffline).toBeNull();
    expect(zeroDelta.lastTickAt).toBe(t0);

    // Future lastTickAt (clock skewed +1h ahead of nowMs) -> clamped to 0s, heals lastTickAt
    const futureSkew: GameState = { ...base, lastTickAt: t0 + 3_600_000 };
    const afterFuture = applyOfflineDelta(futureSkew, t0);
    expect(afterFuture.pendingOffline).toBeNull();
    expect(afterFuture.lastTickAt).toBe(t0);

    // Negative lastTickAt -> huge delta clamped at 86400s
    const negativeLastTick: GameState = { ...base, lastTickAt: -500_000 };
    const afterNeg = applyOfflineDelta(negativeLastTick, t0);
    expect(afterNeg.pendingOffline?.dtSec).toBe(86_400);
    expect(afterNeg.pendingOffline?.orbsCount).toBe(40);

    // >24h (10 days) -> clamped to 86400s
    const tenDaysMs = 10 * 86_400 * 1000;
    const afterTenDays = applyOfflineDelta(base, t0 + tenDaysMs);
    expect(afterTenDays.pendingOffline?.dtSec).toBe(86_400);
    expect(afterTenDays.pendingOffline?.daoNienGained).toBe(86_400 / 15);
    expect(afterTenDays.pendingOffline?.templeCycles).toBe(86_400 / 60);
    expect(afterTenDays.pendingOffline?.orbsCount).toBe(40);
  });

  // REAL BUG PROBE #1A: src/engine/save.ts:412-421
  it('BUG PROBE: deserializeGameState must reject truncated version-1 JSON missing required sub-objects', () => {
    const truncated = JSON.stringify({
      version: 1,
      created: true,
      cultivation: {},
      currencies: {},
    });
    expect(deserializeGameState(truncated)).toBeNull();
  });

  // REAL BUG PROBE #1B: src/engine/save.ts:227-229
  it('BUG PROBE: applyOfflineDelta must guard non-finite lastTickAt against NaN offline summary', () => {
    const t0 = 50_000_000;
    const corruptedTick = createInitialGameState('Lỗi Giờ', 'male', 'ti', t0);
    (corruptedTick as unknown as { lastTickAt: unknown }).lastTickAt = 'not_a_number';
    const res = applyOfflineDelta(corruptedTick, t0 + 120_000);
    expect(Number.isFinite(res.pendingOffline?.dtSec ?? 0)).toBe(true);
    expect(Number.isFinite(res.pendingOffline?.tiExp ?? 0)).toBe(true);
  });
});

describe('Probe 5: Crafting, Lv-Gated Equip Slots & Inventory Exploits', () => {
  it('rejects alchemy and forging when materials or Linh Thạch are insufficient and leaves inventory intact', () => {
    const t0 = 7_000_000;
    const poor = createInitialGameState('Nghèo Khó', 'male', 'ti', t0);
    poor.currencies.linhThach = 0;

    const alchFail = craftAlchemy(poor, ALCHEMY_RECIPES[0].id, t0);
    expect(alchFail.ok).toBe(false);
    expect(alchFail.state).toEqual(poor);

    const forgeFail = forgeEquip(poor, FORGE_RECIPES[0].recipeId, t0);
    expect(forgeFail.ok).toBe(false);
    expect(forgeFail.state).toEqual(poor);

    // Sufficient LT, missing materials
    const noMats: GameState = {
      ...poor,
      currencies: { ...poor.currencies, linhThach: 500_000 },
      inventory: [],
    };
    expect(craftAlchemy(noMats, 1, t0).ok).toBe(false);
    expect(forgeEquip(noMats, 1, t0).ok).toBe(false);
  });

  it('enforces Lv-gating for Pháp Bảo slots (1,7,13,16,19,22) and Cổ Bảo slots (15,18,21)', () => {
    const t0 = 8_000_000;
    expect(CALC_CONSTANTS.fabaoSlotUnlockLevels).toEqual([1, 7, 13, 16, 19, 22]);
    expect(CALC_CONSTANTS.gubaoSlotUnlockLevels).toEqual([15, 18, 21]);

    // Cổ Bảo slot gating: Lv 14 blocks all 3 slots; Lv 15 unlocks slot 0; Lv 18 unlocks slot 1; Lv 21 unlocks slot 2
    let state = createInitialGameState('Cổ Bảo', 'male', 'ti', t0);
    state.currencies.coDuyen = 5000;
    state.cultivation.ti.level = 14;
    state = acquireGubao(state, GUBAO_CATALOG[0].id, t0).state;
    expect(equipGubao(state, GUBAO_CATALOG[0].id, 0, t0).ok).toBe(false);
    expect(equipGubao(state, GUBAO_CATALOG[0].id, 1, t0).ok).toBe(false);
    expect(equipGubao(state, GUBAO_CATALOG[0].id, 2, t0).ok).toBe(false);

    state.cultivation.ti.level = 15;
    expect(equipGubao(state, GUBAO_CATALOG[0].id, 0, t0).ok).toBe(true);
    expect(equipGubao(state, GUBAO_CATALOG[0].id, 1, t0).ok).toBe(false);

    state.cultivation.ti.level = 18;
    expect(equipGubao(state, GUBAO_CATALOG[0].id, 1, t0).ok).toBe(true);
    expect(equipGubao(state, GUBAO_CATALOG[0].id, 2, t0).ok).toBe(false);

    state.cultivation.ti.level = 21;
    expect(equipGubao(state, GUBAO_CATALOG[0].id, 2, t0).ok).toBe(true);

    // Pháp Bảo auto-slot fill respects unlocked count at each threshold [1, 7, 13, 16, 19, 22]
    let fbState = createInitialGameState('Pháp Bảo', 'male', 'ti', t0);
    for (let i = 0; i < 6; i++) {
      fbState.inventory = addItemToInventory(
        fbState.inventory,
        31122,
        1,
        {
          uid: `fb_test_${i}`,
          name: `Ấn Sấm Sét #${i + 1}`,
          category: 'equip',
          quality: 'blue',
          slotType: 'fabao',
          levelReq: 1,
          stats: { hp_attack: 100 },
        },
      );
    }

    // At Lv 1 only 1 Pháp Bảo can occupy slots; equipping a 2nd without explicit index replaces slot 0
    fbState = equipInventoryItem(fbState, 'fb_test_0', t0).state;
    expect(fbState.equipped.fabao.filter(Boolean)).toHaveLength(1);
    fbState = equipInventoryItem(fbState, 'fb_test_1', t0).state;
    expect(fbState.equipped.fabao.filter(Boolean)).toHaveLength(1); // still 1 unlocked slot

    // Level up through 7, 13, 16, 19, 22 and verify each threshold opens 1 more slot
    const thresholds = [7, 13, 16, 19, 22];
    thresholds.forEach((lv, idx) => {
      fbState = {
        ...fbState,
        cultivation: { ...fbState.cultivation, ti: { ...fbState.cultivation.ti, level: lv } },
      };
      const uid = fbState.inventory.find((it) => it.slotType === 'fabao')!.uid;
      fbState = equipInventoryItem(fbState, uid, t0 + lv).state;
      expect(fbState.equipped.fabao.filter(Boolean)).toHaveLength(idx + 2);
    });
  });

  it('prevents selling or dismantling equipped items directly until unequipped', () => {
    const t0 = 9_000_000;
    let state = createInitialGameState('Trang Bị', 'male', 'ti', t0);
    state = forgeEquip(state, 1, t0).state;
    const eq = state.inventory.find((i) => i.category === 'equip')!;
    state = equipInventoryItem(state, eq.uid, t0 + 100).state;

    expect(sellInventoryItem(state, eq.uid, 1, t0 + 200).ok).toBe(false);
    expect(dismantleInventoryItem(state, eq.uid, t0 + 200).ok).toBe(false);

    const unequipped = unequipSlot(state, 'weapon', t0 + 300);
    expect(unequipped.ok).toBe(true);
    expect(dismantleInventoryItem(unequipped.state, eq.uid, t0 + 400).ok).toBe(true);
  });

  // REAL BUG PROBE #2: src/engine/crafting.ts:758-767
  it('BUG PROBE: equipInventoryItem rejects equipping into a locked Pháp Bảo slot index instead of silently overwriting slot 0', () => {
    const t0 = 9_500_000;
    let state = createInitialGameState('Khóa Ô', 'male', 'ti', t0); // Lv 1 => only slot 0 unlocked
    state.inventory = addItemToInventory(state.inventory, 31122, 1, {
      uid: 'fb_0',
      name: 'Pháp Bảo 1',
      category: 'equip',
      quality: 'blue',
      slotType: 'fabao',
      levelReq: 1,
      stats: { hp_attack: 50 },
    });
    state.inventory = addItemToInventory(state.inventory, 31123, 1, {
      uid: 'fb_1',
      name: 'Pháp Bảo 2',
      category: 'equip',
      quality: 'blue',
      slotType: 'fabao',
      levelReq: 1,
      stats: { hp_attack: 60 },
    });

    state = equipInventoryItem(state, 'fb_0', t0, 0).state;
    // Slot 2 requires Lv 13; at Lv 1 this MUST fail (ok: false) instead of replacing slot 0
    const lockedAttempt = equipInventoryItem(state, 'fb_1', t0 + 100, 2);
    expect(lockedAttempt.ok).toBe(false);
    expect(lockedAttempt.state.equipped.fabao[0]?.uid).toBe('fb_0');
  });

  // REAL BUG PROBE #3: src/engine/crafting.ts:874-929
  it('BUG PROBE: dismantleInventoryItem (Luyện Hóa) must not allow infinite duplication of Mảnh Sắt (62093) & Linh Thạch', () => {
    const t0 = 9_800_000;
    const state = createInitialGameState('Luyện Hóa', 'male', 'ti', t0);
    const ironShard = state.inventory.find((i) => i.itemId === 62093)!;
    const initialCount = countInventoryItem(state.inventory, 62093);
    expect(initialCount).toBe(5);

    const res = dismantleInventoryItem(state, ironShard.uid, t0);
    // Dismantling a basic crafting material (62093) should either be rejected (equip-only)
    // or certainly must NOT net-increase 62093 from 5 to 6!
    if (res.ok) {
      expect(countInventoryItem(res.state.inventory, 62093)).toBeLessThan(initialCount);
    } else {
      expect(res.ok).toBe(false);
    }
  });
});

describe('Probe 6: Long-Run Simulation & Bounded Buffer Stress', () => {
  it('runs 2,000 continuous combat + cultivation ticks with bounded EventBus (<=250) and finite numbers', () => {
    const t0 = 10_000_000;
    let state = createInitialGameState('Trường Sinh', 'male', 'ti', t0);
    const bus = new GameEventBus(250);

    for (let step = 1; step <= 2000; step++) {
      const now = t0 + step * 500;
      const c = tickCultivation(state, 500, now);
      bus.emitAll(c.events);
      const b = stepCombat(c.state, 500, now);
      bus.emitAll(b.events);
      state = b.state;
    }

    expect(bus.getEvents().length).toBeLessThanOrEqual(250);
    expect(Number.isFinite(state.cultivation.ti.exp)).toBe(true);
    expect(Number.isFinite(state.currencies.linhThach)).toBe(true);
    expect(Number.isFinite(state.combat.playerHp)).toBe(true);
    expect(state.combat.killCount).toBeGreaterThan(0);
    expect(state.cultivation.daoNien).toBeGreaterThan(1);
  });
});
