import { describe, expect, it } from 'vitest';
import {
  FORGE_CONSTANTS,
  SECT_SHOP_ITEMS,
  TEMPLE_STAGES,
  getTowerFloorConfig,
} from '../../src/data/items';
import { CALC_CONSTANTS } from '../../src/data/realms';
import {
  castManualSkill,
  challengeTowerFloor,
  enterTempleStage,
  stepCombat,
  sweepTower,
  toggleBossFight,
  useCombatPill,
} from '../../src/engine/combat';
import {
  addItemToInventory,
  countInventoryItem,
  craftAlchemy,
  dismantleInventoryItem,
  equipInventoryItem,
  forgeEquip,
  harvestPlot,
  plantSeed,
  sellInventoryItem,
  tickGarden,
  unlockGardenPlot,
  useInventoryItem,
  waterPlot,
} from '../../src/engine/crafting';
import {
  calcAlchemyExp,
  calcForgeExp,
  computeDerivedStats,
  getTuTuongSuitCount,
} from '../../src/engine/formulas';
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
} from '../../src/engine/progression';
import { createInitialGameState } from '../../src/engine/save';
import type { GameState } from '../../src/types/game';

describe('Bí Cảnh Combat, Manual GCD, Pill CD & Trấn Yêu Tháp', () => {
  it('enters Bí Cảnh stages 10001..10219 with level gating and audio/VFX cues', () => {
    const t0 = 1_000_000;
    const state = createInitialGameState('Chiến Giả', 'male', 'ti', t0);

    expect(TEMPLE_STAGES[0].id).toBe(10001);
    expect(TEMPLE_STAGES[TEMPLE_STAGES.length - 1].id).toBe(10219);
    expect(TEMPLE_STAGES).toHaveLength(16);

    // Gated if level < reqLevel
    const blocked = enterTempleStage(state, 10219, t0);
    expect(blocked.ok).toBe(false);

    // Allowed when meeting reqLevel
    const highLv: GameState = {
      ...state,
      cultivation: { ...state.cultivation, ti: { ...state.cultivation.ti, level: 23 } },
    };
    const entered = enterTempleStage(highLv, 10219, t0);
    expect(entered.ok).toBe(true);
    expect(entered.state.combat.stageId).toBe(10219);
    expect(entered.state.combat.enemy?.name).toBe('Thiên Vệ');
    expect(entered.events.some((e) => e.type === 'BGM' && e.cue === 'BGM_mijinLoop')).toBe(true);
    expect(entered.events.some((e) => e.type === 'AMB' && e.cue === 'Amb_mijin_loop')).toBe(true);
    expect(entered.events.some((e) => e.type === 'VFX' && e.effect === 'ef_yun_open')).toBe(true);
  });

  it('enforces 0.8s manual GCD, skill CD, 20s combat pill CD, and auto-combat kill/boss unlock', () => {
    const t0 = 2_000_000;
    let state = createInitialGameState('Kiếm Tu', 'male', 'ti', t0);
    state.cultivation.bonusPhysique = 200; // Strong enough to defeat mob/boss fast

    // Cast skill 1001 manually
    const c1 = castManualSkill(state, 1001, t0);
    expect(c1.ok).toBe(true);
    expect(c1.state.combat.manualOpReadyAt).toBe(t0 + CALC_CONSTANTS.manualOpCdSec * 1000);

    // Within 0.8s GCD -> rejected
    const c2 = castManualSkill(c1.state, 1000, t0 + 400);
    expect(c2.ok).toBe(false);

    // After 0.8s GCD, skill 1000 (CD 0.5s) succeeds, while skill 1001 (CD 3s) is still on CD
    const c3Blocked = castManualSkill(c1.state, 1001, t0 + 900);
    expect(c3Blocked.ok).toBe(false);
    const c3Ok = castManualSkill(c1.state, 1000, t0 + 900);
    expect(c3Ok.ok).toBe(true);

    // Combat pill: damage player first, then heal + enforce 20s CD
    const hurt: GameState = {
      ...c3Ok.state,
      combat: { ...c3Ok.state.combat, playerHp: 10, playerMp: 5 },
    };
    const pill1 = useCombatPill(hurt, t0 + 1000);
    expect(pill1.ok).toBe(true);
    expect(pill1.state.combat.playerHp).toBeGreaterThan(10);
    expect(pill1.state.combat.drugReadyAt).toBe(t0 + 1000 + CALC_CONSTANTS.drugCdSec * 1000);
    expect(countInventoryItem(pill1.state.inventory, 63801)).toBe(2);

    const pillCd = useCombatPill(pill1.state, t0 + 10_000);
    expect(pillCd.ok).toBe(false);
    const pillReady = useCombatPill(pill1.state, t0 + 21_500);
    expect(pillReady.ok).toBe(true);

    // Boss fight & stage unlock on kill
    let bossState = toggleBossFight(pillReady.state, true, t0 + 22_000).state;
    bossState.cultivation.bonusPhysique = 500;
    for (let i = 0; i < 15 && !bossState.world.clearedStageIds.includes(10001); i++) {
      bossState = stepCombat(bossState, 1000, t0 + 23_000 + i * 1000).state;
    }
    expect(bossState.world.clearedStageIds).toContain(10001);
    expect(bossState.world.unlockedStageIds).toContain(10002);
  });

  it('supports Trấn Yêu Tháp floors 1..1500, floor challenge, victory rewards & sweepTower', () => {
    const t0 = 3_000_000;
    const f1 = getTowerFloorConfig(1);
    const f1500 = getTowerFloorConfig(1500);
    expect(f1.floor).toBe(1);
    expect(f1500.floor).toBe(1500);
    expect(f1500.level).toBe(35);
    expect(f1500.hp).toBeGreaterThan(f1.hp);

    let state = createInitialGameState('Tháp Chủ', 'male', 'ti', t0);
    state.cultivation.bonusPhysique = 500;

    // Cannot skip to floor 2 before clearing floor 1
    expect(challengeTowerFloor(state, 2, t0).ok).toBe(false);
    // Cannot sweep with 0 cleared floors
    expect(sweepTower(state, t0).ok).toBe(false);

    let ch = challengeTowerFloor(state, 1, t0);
    expect(ch.ok).toBe(true);
    expect(ch.events.some((e) => e.type === 'BGM' && e.cue === 'BGM_zhenyaota')).toBe(true);

    let cur = ch.state;
    for (let i = 0; i < 15 && cur.combat.battleStatus === 'fighting'; i++) {
      cur = stepCombat(cur, 1000, t0 + (i + 1) * 1000).state;
    }
    expect(cur.combat.battleStatus).toBe('victory');
    expect(cur.world.towerHighestFloor).toBe(1);
    expect(cur.world.towerCurrentFloor).toBe(2);

    const sweep1 = sweepTower(cur, t0 + 20_000);
    expect(sweep1.ok).toBe(true);
    expect(sweep1.state.world.towerSweptToday).toBe(true);
    expect(sweep1.state.currencies.linhThach).toBeGreaterThan(cur.currencies.linhThach);

    // Second sweep on same day blocked
    const sweep2 = sweepTower(sweep1.state, t0 + 21_000);
    expect(sweep2.ok).toBe(false);
  });
});

describe('Alchemy, Forging, Vườn Thuốc & Bag Actions', () => {
  it('scales Alchemy XP with compound_add_drug_exp rank & quality and emits UI_liandanNormal_fb', () => {
    expect(calcAlchemyExp('white', 1, true)).toBe(10);
    expect(calcAlchemyExp('purple', 3, true)).toBe(450);
    expect(calcAlchemyExp('orange', 5, true)).toBe(2000);

    const t0 = 4_000_000;
    let state = createInitialGameState('Đan Sư', 'female', 'fa', t0);
    state.currencies.linhThach = 10_000;
    state.inventory = addItemToInventory(state.inventory, 62097, 100);

    // Recipe 19 (Hồi Linh Đan, green, fail 10%) -> find seed that succeeds
    let crafted = false;
    for (let seed = 1; seed < 50; seed++) {
      const res = craftAlchemy({ ...state, rngSeed: seed }, 19, t0);
      expect(res.events.some((e) => e.type === 'SFX' && e.cue === 'UI_liandanNormal_fb')).toBe(true);
      if (res.ok) {
        crafted = true;
        expect(res.state.craft.alchemyExp).toBe(25); // green=25 * rank 1
        expect(res.state.craft.totalPillsCrafted).toBe(1);
        expect(countInventoryItem(res.state.inventory, 63801)).toBe(4);
        break;
      }
    }
    expect(crafted).toBe(true);
  });

  it('verifies Forge fail exp 0.33333, 10% inspired 2x, 10% refund, and UI_forgeNormal_fb', () => {
    expect(FORGE_CONSTANTS.failExpMultiplier).toBe(0.33333);
    expect(calcForgeExp('green', 2, false, false)).toBe(Math.floor(25 * 2 * 0.33333)); // 16
    expect(calcForgeExp('blue', 2, true, true)).toBe(65 * 2 * 2); // 260

    const t0 = 5_000_000;
    let base = createInitialGameState('Khí Sư', 'male', 'ti', t0);
    base.currencies.linhThach = 50_000;

    let sawInspired = false;
    let sawRefund = false;
    let sawNormal = false;

    for (let seed = 1; seed <= 250; seed++) {
      const testState: GameState = {
        ...base,
        rngSeed: seed,
        inventory: addItemToInventory(
          addItemToInventory([], 62092, 5),
          62093,
          5,
        ),
      };
      const res = forgeEquip(testState, 1, t0 + seed);
      expect(res.ok).toBe(true);
      expect(res.events.some((e) => e.type === 'SFX' && e.cue === 'UI_forgeNormal_fb')).toBe(true);

      const craftEv = res.events.find((e) => e.type === 'PROGRESSION' && e.kind === 'craft');
      const detail = craftEv && craftEv.type === 'PROGRESSION' ? craftEv.detail : {};
      if (detail.inspired) sawInspired = true;
      if (detail.refunded) {
        sawRefund = true;
        // Refunded floor(5 * 0.5) = 2 of first material (62092)
        expect(countInventoryItem(res.state.inventory, 62092)).toBe(2);
      }
      if (!detail.inspired && !detail.refunded) sawNormal = true;
      if (sawInspired && sawRefund && sawNormal) break;
    }

    expect(sawInspired).toBe(true);
    expect(sawRefund).toBe(true);
    expect(sawNormal).toBe(true);
  });

  it('grows and harvests Vườn Thuốc herbs deterministically using nowMs', () => {
    const t0 = 6_000_000;
    let state = createInitialGameState('Dược Nông', 'female', 'fa', t0);

    const p = plantSeed(state, 0, 64901, t0); // 30s grow time
    expect(p.ok).toBe(true);
    expect(p.events.some((e) => e.type === 'SFX' && e.cue === 'UI_Crop_fb')).toBe(true);

    // Not ready at +29s
    const notReady = tickGarden(p.state, t0 + 29_000);
    expect(notReady.house.plots[0].ready).toBe(false);
    expect(harvestPlot(notReady, 0, t0 + 29_000).ok).toBe(false);

    // Ready at +30s
    const ready = tickGarden(p.state, t0 + 30_000);
    expect(ready.house.plots[0].ready).toBe(true);
    const harv = harvestPlot(ready, 0, t0 + 30_000);
    expect(harv.ok).toBe(true);
    expect(harv.events.some((e) => e.type === 'SFX' && e.cue === 'UI_Harvest_fb')).toBe(true);
    expect(countInventoryItem(harv.state.inventory, 62097)).toBe(9); // 6 starter + 3 harvested

    // Watering accelerates by 15s
    const p2 = plantSeed(harv.state, 1, 64901, t0 + 31_000).state;
    const w1 = waterPlot(p2, 1, t0 + 31_000).state;
    expect(w1.house.plots[1].ready).toBe(false);
    const w2 = waterPlot(w1, 1, t0 + 31_000);
    expect(w2.state.house.plots[1].ready).toBe(true);

    // Unlock plot 4 (index 4 -> cost 1200)
    expect(unlockGardenPlot(w2.state, 4, t0 + 32_000).ok).toBe(false);
    const rich = { ...w2.state, currencies: { ...w2.state.currencies, linhThach: 2000 } };
    expect(unlockGardenPlot(rich, 4, t0 + 32_000).ok).toBe(true);
  });

  it('supports all Túi Bí Cảnh actions: Sử dụng, Trang Bị, Bán, Luyện Hóa', () => {
    const t0 = 7_000_000;
    let state = createInitialGameState('Hành Giả', 'male', 'ti', t0);
    state.currencies.linhThach = 5000;

    // 1. Forge an item and Trang Bị
    const forged = forgeEquip(state, 1, t0);
    expect(forged.ok).toBe(true);
    const eqItem = forged.state.inventory.find((i) => i.category === 'equip')!;
    const equipped = equipInventoryItem(forged.state, eqItem.uid, t0 + 100);
    expect(equipped.ok).toBe(true);
    expect(equipped.state.equipped.weapon?.uid).toBe(eqItem.uid);
    expect(equipped.events.some((e) => e.type === 'SFX' && e.cue === 'UI_ItemEquip_fb')).toBe(true);

    // 2. Sử dụng (Tụ Khí Đan quality scaling, Arcanum Physique pill)
    let bagState = {
      ...equipped.state,
      inventory: addItemToInventory(
        addItemToInventory(equipped.state.inventory, 63901, 1, { quality: 'orange' }),
        63811,
        1,
      ),
    };
    const tuiKhiUid = bagState.inventory.find((i) => i.itemId === 63901)!.uid;
    const usedQi = useInventoryItem(bagState, tuiKhiUid, t0 + 200);
    expect(usedQi.ok).toBe(true);
    expect(usedQi.state.cultivation.ti.exp).toBe(500 * 10); // orange = 10x

    const xichHuyetUid = usedQi.state.inventory.find((i) => i.itemId === 63811)!.uid;
    const usedArc = useInventoryItem(usedQi.state, xichHuyetUid, t0 + 300);
    expect(usedArc.ok).toBe(true);
    expect(usedArc.state.cultivation.bonusPhysique).toBe(25);

    // 3. Bán
    const matItem = usedArc.state.inventory.find((i) => i.itemId === 62097)!;
    const ltBeforeSell = usedArc.state.currencies.linhThach;
    const sold = sellInventoryItem(usedArc.state, matItem.uid, 2, t0 + 400);
    expect(sold.ok).toBe(true);
    expect(sold.state.currencies.linhThach).toBeGreaterThan(ltBeforeSell);

    // 4. Luyện Hóa (dismantle)
    const forged2 = forgeEquip(
      { ...sold.state, inventory: addItemToInventory(addItemToInventory(sold.state.inventory, 62092, 5), 62093, 5) },
      1,
      t0 + 500,
    ).state;
    const eq2 = forged2.inventory.find((i) => i.category === 'equip')!;
    const cpdBefore = forged2.currencies.congPhapDiem;
    const dismantled = dismantleInventoryItem(forged2, eq2.uid, t0 + 600);
    expect(dismantled.ok).toBe(true);
    expect(dismantled.state.currencies.congPhapDiem).toBeGreaterThan(cpdBefore);
    expect(dismantled.state.inventory.some((i) => i.uid === eq2.uid)).toBe(false);
  });
});

describe('Thần Thông, Công Pháp, Linh Thú, Cổ Bảo (Tứ Tượng), Tông Môn, Khu Chợ & Nhiệm Vụ', () => {
  it('upgrades & equips Thần Thông and Công Pháp', () => {
    const t0 = 8_000_000;
    let state = createInitialGameState('Pháp Sư', 'female', 'fa', t0);
    state.cultivation.fa.level = 10;
    state.currencies.linhThach = 20_000;
    state.currencies.congPhapDiem = 2000;

    // Insufficient resources emits UI_SkillUpFail
    const failSkill = learnOrUpgradeSkill(
      { ...state, currencies: { ...state.currencies, linhThach: 0 } },
      3001,
      t0,
    );
    expect(failSkill.ok).toBe(false);
    expect(failSkill.events.some((e) => e.type === 'SFX' && e.cue === 'UI_SkillUpFail')).toBe(true);

    // Learn & equip Tiểu Hỏa Cầu Thuật (3001)
    const upSkill = learnOrUpgradeSkill(state, 3001, t0);
    expect(upSkill.ok).toBe(true);
    expect(upSkill.events.some((e) => e.type === 'SFX' && e.cue === 'UI_SkillUp_fb')).toBe(true);
    const eqSkill = equipSkillToSlot(upSkill.state, 3001, 2, t0 + 100);
    expect(eqSkill.state.skills.equippedLoadout[2]).toBe(3001);

    // Công Pháp: 1002 requires 1001@4
    expect(learnOrUpgradeInnerSkill(eqSkill.state, 1002, t0 + 200).ok).toBe(false);
    let inner = eqSkill.state;
    for (let i = 0; i < 4; i++) {
      const r = learnOrUpgradeInnerSkill(inner, 1001, t0 + 300 + i * 100);
      expect(r.ok).toBe(true);
      expect(r.events.some((e) => e.type === 'SFX' && e.cue.startsWith('UI_gongfaLevelUp_'))).toBe(true);
      expect(r.events.some((e) => e.type === 'VFX' && e.effect === 'ef_UI_innerskill')).toBe(true);
      inner = r.state;
    }
    const learn1002 = learnOrUpgradeInnerSkill(inner, 1002, t0 + 900);
    expect(learn1002.ok).toBe(true);
  });

  it('unlocks, feeds, deploys Linh Thú and verifies Cổ Bảo Tứ Tượng (1003) 2/4-piece bonuses', () => {
    const t0 = 9_000_000;
    let state = createInitialGameState('Ngự Thú', 'male', 'ti', t0);
    state.cultivation.ti.level = 21;
    state.cultivation.dualPathUnlocked = true;
    state.currencies.coDuyen = 5000;
    state.inventory = addItemToInventory(state.inventory, 68504, 15);

    // Linh Thú: unlock 81004 Ngọc Nhãn Hồ (cost 12 stones), feed, set active
    const unlocked = unlockPet(state, 81004, t0);
    expect(unlocked.ok).toBe(true);
    const fed = feedPet(unlocked.state, 81004, true, t0 + 100);
    expect(fed.ok).toBe(true);
    expect(fed.state.pets.owned[81004].level).toBeGreaterThanOrEqual(2);
    const active = setActivePet(fed.state, 81004, t0 + 200);
    expect(active.state.pets.activePetId).toBe(81004);

    // Cổ Bảo Tứ Tượng suit 1003: relics 91002, 91003, 91004, 91005
    const baseDerived = computeDerivedStats(active.state, t0 + 300);

    let r2 = acquireGubao(active.state, 91002, t0 + 310).state;
    r2 = acquireGubao(r2, 91003, t0 + 320).state;
    expect(getTuTuongSuitCount(r2)).toBe(2);
    const d2 = computeDerivedStats(r2, t0 + 330);
    // 2-piece grants +8% exp_rate_pct (plus Dao Quang Linh Ngọc's +5%)
    expect(d2.exp_rate_bonus_pct).toBeGreaterThanOrEqual(baseDerived.exp_rate_bonus_pct + 8);

    let r4 = acquireGubao(r2, 91004, t0 + 340).state;
    r4 = acquireGubao(r4, 91005, t0 + 350).state;
    expect(getTuTuongSuitCount(r4)).toBe(4);
    const d4 = computeDerivedStats(r4, t0 + 360);
    // 4-piece grants +18% exp_rate_pct and +8% all_base_bonus_addition
    expect(d4.all_base_bonus_addition).toBe(baseDerived.all_base_bonus_addition + 8);
    expect(d4.exp_rate_bonus_pct).toBeGreaterThan(d2.exp_rate_bonus_pct);

    const eqRelic = equipGubao(r4, 91004, 2, t0 + 370);
    expect(eqRelic.ok).toBe(true);
    expect(eqRelic.state.relics.equipped[2]).toBe(91004);
  });

  it('handles Tông Môn, Khu Chợ refresh/buy & Nhiệm Vụ claim', () => {
    const t0 = 10_000_000;
    let state = createInitialGameState('Môn Đồ', 'female', 'fa', t0);
    state.currencies.linhThach = 10_000;
    state.currencies.coDuyen = 500;

    // Tông Môn donate & shop
    const don = donateSect(state, 'lt', t0);
    expect(don.ok).toBe(true);
    expect(don.state.currencies.sectContribution).toBe(30);
    const shop1 = SECT_SHOP_ITEMS[0]; // costContribution 20
    const boughtSect = buySectShopItem(don.state, shop1.id, t0 + 100);
    expect(boughtSect.ok).toBe(true);
    expect(boughtSect.state.sect.boughtShopIds).toContain(shop1.id);

    // Khu Chợ refresh & buy
    const ref = refreshMarket(boughtSect.state, t0 + 200);
    expect(ref.ok).toBe(true);
    expect(ref.state.market.deals).toHaveLength(6);
    const deal = ref.state.market.deals.find((d) => d.currency === 'linh_thach') ?? ref.state.market.deals[0];
    const boughtDeal = buyMarketDeal(ref.state, deal.id, t0 + 300);
    expect(boughtDeal.ok).toBe(true);
    expect(boughtDeal.state.market.deals.find((d) => d.id === deal.id)?.purchased).toBe(true);

    // Nhiệm Vụ claim
    const questReady: GameState = {
      ...boughtDeal.state,
      quests: { ...boughtDeal.state.quests, yunqiUsed: 3 },
    };
    const claimed = claimQuest(questReady, 'q_yunqi', t0 + 400);
    expect(claimed.ok).toBe(true);
    expect(claimed.state.quests.claimedIds).toContain('q_yunqi');
    expect(claimed.state.currencies.linhThach).toBe(questReady.currencies.linhThach + 250);
  });
});
