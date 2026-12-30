import {
  ALCHEMY_RECIPES,
  FORGE_CONSTANTS,
  FORGE_RECIPES,
  ITEMS_CATALOG,
  TUI_KHI_DAN_QUALITY_MULT,
  getItemInfo,
} from '../data/items';
import { CALC_CONSTANTS, getStageForLevel } from '../data/realms';
import { PETS_CATALOG } from '../data/skills';
import type {
  CraftQuality,
  EquipSlotType,
  GameState,
  InventoryItem,
  QualityTier,
  StatModifiers,
} from '../types/game';
import type { EngineActionResult } from './cultivation';
import { createEventCollector } from './eventBus';
import {
  calcAlchemyExp,
  calcForgeExp,
  computeDerivedStats,
  getAlchemyRankInfo,
  getForgeRankInfo,
} from './formulas';
import { pickOne, rollPercent, weightedPick } from './rng';

export function countInventoryItem(inventory: ReadonlyArray<InventoryItem>, itemId: number): number {
  let total = 0;
  for (const item of inventory) {
    if (item.itemId === itemId) total += item.quantity;
  }
  return total;
}

export function addItemToInventory(
  inventory: ReadonlyArray<InventoryItem>,
  itemId: number,
  quantity: number,
  overrides?: Partial<InventoryItem>,
  uidSeed?: number,
): InventoryItem[] {
  if (quantity <= 0) return [...inventory];
  const info = getItemInfo(itemId);
  const category = overrides?.category ?? info.category;
  const quality = overrides?.quality ?? info.quality;
  const name = overrides?.name ?? info.name;

  if (category === 'equip') {
    const out = [...inventory];
    for (let i = 0; i < quantity; i++) {
      const uid =
        overrides?.uid ?? `eq_${itemId}_${uidSeed ?? out.length}_${i}_${out.length}`;
      out.push({
        uid,
        itemId,
        name,
        category: 'equip',
        quality,
        quantity: 1,
        slotType: overrides?.slotType,
        pathReq: overrides?.pathReq,
        levelReq: overrides?.levelReq,
        stats: overrides?.stats,
        refineLevel: overrides?.refineLevel ?? 0,
      });
    }
    return out;
  }

  const idx = inventory.findIndex(
    (it) => it.itemId === itemId && it.quality === quality && it.category !== 'equip',
  );
  if (idx >= 0) {
    return inventory.map((it, i) =>
      i === idx ? { ...it, quantity: it.quantity + quantity } : it,
    );
  }

  return [
    ...inventory,
    {
      uid: overrides?.uid ?? `it_${itemId}_${quality}_${inventory.length}`,
      itemId,
      name,
      category,
      quality,
      quantity,
    },
  ];
}

export function consumeInventoryItem(
  inventory: ReadonlyArray<InventoryItem>,
  itemId: number,
  quantity: number,
): InventoryItem[] {
  let rem = quantity;
  const out: InventoryItem[] = [];
  for (const item of inventory) {
    if (rem > 0 && item.itemId === itemId) {
      if (item.quantity > rem) {
        out.push({ ...item, quantity: item.quantity - rem });
        rem = 0;
      } else {
        rem -= item.quantity;
      }
    } else {
      out.push(item);
    }
  }
  return out;
}

export function craftAlchemy(
  state: GameState,
  recipeId: number,
  nowMs: number,
): EngineActionResult {
  const recipe = ALCHEMY_RECIPES.find((r) => r.id === recipeId || r.pillId === recipeId);
  if (!recipe) {
    return { state, events: [], ok: false, message: 'Không tìm thấy đan phương.' };
  }

  if (state.currencies.linhThach < recipe.linhThachCost) {
    return { state, events: [], ok: false, message: 'Không đủ Linh Thạch để luyện đan.' };
  }
  for (const mat of recipe.materials) {
    if (countInventoryItem(state.inventory, mat.itemId) < mat.count) {
      const name = getItemInfo(mat.itemId).name;
      return { state, events: [], ok: false, message: `Thiếu nguyên liệu: ${name} x${mat.count}.` };
    }
  }

  const col = createEventCollector(nowMs);
  let nextInv = [...state.inventory];
  for (const mat of recipe.materials) {
    nextInv = consumeInventoryItem(nextInv, mat.itemId, mat.count);
  }

  const rankInfo = getAlchemyRankInfo(state.craft.alchemyLevel);
  const effectiveFail = Math.max(0, recipe.failRatePct - rankInfo.rateUp);
  const { value: success, nextSeed } = rollPercent(state.rngSeed, 100 - effectiveFail);

  const craftQuality: CraftQuality = recipe.quality === 'red' ? 'orange' : recipe.quality;
  const expGain = calcAlchemyExp(craftQuality, state.craft.alchemyLevel, success);

  let alchemyLevel = state.craft.alchemyLevel;
  let alchemyExp = state.craft.alchemyExp + expGain;
  while (alchemyLevel < 10) {
    const req = getAlchemyRankInfo(alchemyLevel).expReq;
    if (alchemyExp >= req) {
      alchemyExp -= req;
      alchemyLevel += 1;
    } else {
      break;
    }
  }

  if (success) {
    nextInv = addItemToInventory(nextInv, recipe.pillId, 1, {
      name: recipe.name,
      category: 'pill',
      quality: recipe.quality,
    });
  }

  col.sfx('UI_liandanNormal_fb');
  col.vfx(`ef_UI_jilian_${success ? craftQuality : 'white'}`, {
    value: success ? recipe.name : 'Thất Bại',
  });
  if (success) {
    col.vfx('ef_UI_get_reward', { value: `${recipe.name} x1` });
  }
  col.progression('craft', {
    kind: 'alchemy',
    recipeId: recipe.id,
    pillId: recipe.pillId,
    success,
    expGain,
    alchemyLevel,
  });

  return {
    state: {
      ...state,
      rngSeed: nextSeed,
      currencies: {
        ...state.currencies,
        linhThach: state.currencies.linhThach - recipe.linhThachCost,
      },
      inventory: nextInv,
      craft: {
        ...state.craft,
        alchemyLevel,
        alchemyExp,
        totalPillsCrafted: state.craft.totalPillsCrafted + (success ? 1 : 0),
      },
      quests: {
        ...state.quests,
        pillsCrafted: state.quests.pillsCrafted + (success ? 1 : 0),
      },
    },
    events: col.events,
    ok: success,
    message: success
      ? `Luyện đan thành công: ${recipe.name} (+${expGain} EXP)!`
      : `Luyện đan thất bại (+${expGain} EXP).`,
  };
}

function scaleStatsByQuality(base: StatModifiers, quality: QualityTier): StatModifiers {
  const mult = FORGE_CONSTANTS.qualityStatMult[quality] ?? 1;
  const out: StatModifiers = {};
  const keys = Object.keys(base) as Array<keyof StatModifiers>;
  for (const k of keys) {
    const v = base[k];
    if (typeof v === 'number') {
      out[k] = Math.max(1, Math.round(v * mult));
    }
  }
  return out;
}

export function forgeEquip(
  state: GameState,
  recipeId: number,
  nowMs: number,
): EngineActionResult {
  const recipe = FORGE_RECIPES.find((r) => r.recipeId === recipeId || r.equipId === recipeId);
  if (!recipe) {
    return { state, events: [], ok: false, message: 'Không tìm thấy bản vẽ Luyện Khí.' };
  }

  if (state.currencies.linhThach < recipe.linhThachCost) {
    return { state, events: [], ok: false, message: 'Không đủ Linh Thạch để rèn.' };
  }
  for (const mat of recipe.materials) {
    if (countInventoryItem(state.inventory, mat.itemId) < mat.count) {
      const name = getItemInfo(mat.itemId).name;
      return { state, events: [], ok: false, message: `Thiếu nguyên liệu: ${name} x${mat.count}.` };
    }
  }

  const col = createEventCollector(nowMs);
  let nextInv = [...state.inventory];
  for (const mat of recipe.materials) {
    nextInv = consumeInventoryItem(nextInv, mat.itemId, mat.count);
  }

  const rankInfo = getForgeRankInfo(state.craft.forgeLevel);
  const shift = rankInfo.rateUp;
  const w = FORGE_CONSTANTS.baseQualityWeights;
  const qualityWeights: Array<readonly [number, CraftQuality]> = [
    [Math.max(1, w.white - Math.floor(shift * 0.2)), 'white'],
    [Math.max(10, w.green - Math.floor(shift * 0.3)), 'green'],
    [w.blue + Math.floor(shift * 0.3), 'blue'],
    [w.purple + Math.floor(shift * 0.15), 'purple'],
    [w.orange + Math.floor(shift * 0.1), 'orange'],
  ];

  let seed = state.rngSeed;
  const qRoll = weightedPick(seed, qualityWeights);
  seed = qRoll.nextSeed;
  const rolledQuality = qRoll.value;

  const inspiredRoll = rollPercent(seed, FORGE_CONSTANTS.inspiredChancePct);
  seed = inspiredRoll.nextSeed;
  const inspired = inspiredRoll.value;

  const refundRoll = rollPercent(seed, FORGE_CONSTANTS.materialReturnChancePct);
  seed = refundRoll.nextSeed;
  const refunded = refundRoll.value;
  if (refunded && recipe.materials.length > 0) {
    const firstMat = recipe.materials[0];
    nextInv = addItemToInventory(nextInv, firstMat.itemId, Math.max(1, Math.floor(firstMat.count * 0.5)));
  }

  const expGain = calcForgeExp(rolledQuality, state.craft.forgeLevel, true, inspired);
  let forgeLevel = state.craft.forgeLevel;
  let forgeExp = state.craft.forgeExp + expGain;
  while (forgeLevel < 10) {
    const req = getForgeRankInfo(forgeLevel).expReq;
    if (forgeExp >= req) {
      forgeExp -= req;
      forgeLevel += 1;
    } else {
      break;
    }
  }

  const levelReq = recipe.rank <= 2 ? 1 : Math.max(1, recipe.tierLevel - 2);
  nextInv = addItemToInventory(
    nextInv,
    recipe.equipId,
    1,
    {
      name: recipe.name,
      category: 'equip',
      quality: rolledQuality,
      slotType: recipe.slotType,
      pathReq: recipe.pathReq,
      levelReq,
      stats: scaleStatsByQuality(recipe.baseStats, rolledQuality),
      refineLevel: 0,
    },
    seed,
  );

  col.sfx('UI_forgeNormal_fb');
  col.vfx(`ef_UI_jilian_${rolledQuality}`, { value: recipe.name });
  col.vfx('ef_UI_get_reward', { value: `${recipe.name} (${rolledQuality})` });
  col.progression('craft', {
    kind: 'forge',
    recipeId: recipe.recipeId,
    equipId: recipe.equipId,
    quality: rolledQuality,
    inspired,
    refunded,
    expGain,
    forgeLevel,
  });

  return {
    state: {
      ...state,
      rngSeed: seed,
      currencies: {
        ...state.currencies,
        linhThach: state.currencies.linhThach - recipe.linhThachCost,
      },
      inventory: nextInv,
      craft: {
        ...state.craft,
        forgeLevel,
        forgeExp,
        totalItemsForged: state.craft.totalItemsForged + 1,
      },
      quests: {
        ...state.quests,
        itemsForged: state.quests.itemsForged + 1,
      },
    },
    events: col.events,
    ok: true,
    message: `Rèn thành công ${recipe.name}${inspired ? ' [Đốn Ngộ x2 EXP]' : ''}${refunded ? ' [Hoàn Nguyên Liệu]' : ''}!`,
  };
}

export function tickGarden(state: GameState, nowMs: number): GameState {
  let changed = false;
  const plots = state.house.plots.map((plot) => {
    if (!plot.unlocked || plot.seedId === null || plot.plantedAt === null || plot.ready) {
      return plot;
    }
    const elapsed = nowMs - plot.plantedAt + plot.acceleratedMs;
    if (elapsed >= plot.durationMs) {
      changed = true;
      return { ...plot, ready: true };
    }
    return plot;
  });

  if (!changed) return state;
  return {
    ...state,
    house: {
      ...state.house,
      plots,
    },
  };
}

export function plantSeed(
  state: GameState,
  plotIndex: number,
  seedId: number,
  nowMs: number,
): EngineActionResult {
  const plot = state.house.plots[plotIndex];
  if (!plot || !plot.unlocked) {
    return { state, events: [], ok: false, message: 'Ô đất này chưa được khai mở.' };
  }
  if (plot.seedId !== null) {
    return { state, events: [], ok: false, message: 'Ô đất đang có linh thảo sinh trưởng.' };
  }
  const seedDef = ITEMS_CATALOG[seedId];
  if (!seedDef || seedDef.category !== 'seed') {
    return { state, events: [], ok: false, message: 'Hạt giống không hợp lệ.' };
  }
  if (countInventoryItem(state.inventory, seedId) < 1) {
    return { state, events: [], ok: false, message: `Không có ${seedDef.name} trong túi.` };
  }

  const col = createEventCollector(nowMs);
  const nextInv = consumeInventoryItem(state.inventory, seedId, 1);
  const durationMs = (seedDef.growTimeSec ?? 30) * 1000;

  const plots = state.house.plots.map((p, idx) =>
    idx === plotIndex
      ? {
          ...p,
          seedId,
          plantedAt: nowMs,
          durationMs,
          acceleratedMs: 0,
          ready: false,
        }
      : p,
  );

  col.sfx('UI_Crop_fb');
  col.progression('garden', { action: 'plant', plotIndex, seedId });

  return {
    state: {
      ...state,
      inventory: nextInv,
      house: {
        ...state.house,
        plots,
      },
    },
    events: col.events,
    ok: true,
    message: `Đã gieo ${seedDef.name} tại ô ${plotIndex + 1}.`,
  };
}

export function waterPlot(
  state: GameState,
  plotIndex: number,
  nowMs: number,
): EngineActionResult {
  const plot = state.house.plots[plotIndex];
  if (!plot || !plot.unlocked || plot.seedId === null || plot.plantedAt === null) {
    return { state, events: [], ok: false, message: 'Ô đất chưa gieo trồng.' };
  }
  if (plot.ready) {
    return { state, events: [], ok: false, message: 'Linh thảo đã trưởng thành, hãy thu hoạch!' };
  }

  const col = createEventCollector(nowMs);
  const acceleratedMs = plot.acceleratedMs + 15_000;
  const elapsed = nowMs - plot.plantedAt + acceleratedMs;
  const ready = elapsed >= plot.durationMs;

  const plots = state.house.plots.map((p, idx) =>
    idx === plotIndex ? { ...p, acceleratedMs, ready } : p,
  );

  col.sfx('UI_Click_clk');
  col.progression('garden', { action: 'water', plotIndex, ready });

  return {
    state: {
      ...state,
      house: {
        ...state.house,
        plots,
      },
    },
    events: col.events,
    ok: true,
    message: ready ? 'Linh thảo đã chín muồi, sẵn sàng thu hoạch!' : 'Đã tưới linh thủy (-15s).',
  };
}

export function harvestPlot(
  state: GameState,
  plotIndex: number,
  nowMs: number,
): EngineActionResult {
  const synced = tickGarden(state, nowMs);
  const plot = synced.house.plots[plotIndex];
  if (!plot || plot.seedId === null) {
    return { state: synced, events: [], ok: false, message: 'Ô đất trống.' };
  }
  if (!plot.ready) {
    return { state: synced, events: [], ok: false, message: 'Linh thảo chưa trưởng thành.' };
  }

  const seedDef = ITEMS_CATALOG[plot.seedId];
  const outputId = seedDef?.outputItemId ?? 62097;
  const outputQty = seedDef?.outputQty ?? 3;
  const outputInfo = getItemInfo(outputId);

  const col = createEventCollector(nowMs);
  const nextInv = addItemToInventory(synced.inventory, outputId, outputQty);
  const plots = synced.house.plots.map((p, idx) =>
    idx === plotIndex
      ? {
          ...p,
          seedId: null,
          plantedAt: null,
          durationMs: 0,
          acceleratedMs: 0,
          ready: false,
        }
      : p,
  );

  col.sfx('UI_Harvest_fb');
  col.vfx('ef_UI_get_reward', { value: `${outputInfo.name} x${outputQty}` });
  col.progression('garden', { action: 'harvest', plotIndex, outputId, outputQty });

  return {
    state: {
      ...synced,
      inventory: nextInv,
      house: {
        ...synced.house,
        plots,
      },
      quests: {
        ...synced.quests,
        herbsHarvested: synced.quests.herbsHarvested + 1,
      },
    },
    events: col.events,
    ok: true,
    message: `Thu hoạch được ${outputInfo.name} x${outputQty}!`,
  };
}

export function unlockGardenPlot(
  state: GameState,
  plotIndex: number,
  nowMs: number,
): EngineActionResult {
  const plot = state.house.plots[plotIndex];
  if (!plot || plot.unlocked) {
    return { state, events: [], ok: false, message: 'Ô đất đã mở.' };
  }
  const cost = plotIndex * 300;
  if (state.currencies.linhThach < cost) {
    return { state, events: [], ok: false, message: `Cần ${cost} Linh Thạch để khai khẩn ô đất.` };
  }
  const col = createEventCollector(nowMs);
  col.sfx('UI_Click_clk');
  const plots = state.house.plots.map((p, idx) =>
    idx === plotIndex ? { ...p, unlocked: true } : p,
  );
  return {
    state: {
      ...state,
      currencies: { ...state.currencies, linhThach: state.currencies.linhThach - cost },
      house: { ...state.house, plots },
    },
    events: col.events,
    ok: true,
    message: `Đã khai mở ô Vườn Thuốc #${plotIndex + 1}!`,
  };
}

export function useInventoryItem(
  state: GameState,
  uid: string,
  nowMs: number,
): EngineActionResult {
  const item = state.inventory.find((i) => i.uid === uid);
  if (!item || item.quantity <= 0) {
    return { state, events: [], ok: false, message: 'Vật phẩm không tồn tại.' };
  }

  const col = createEventCollector(nowMs);

  // Linh Thú Trứng (68507)
  if (item.itemId === 68507) {
    const unowned = PETS_CATALOG.filter((p) => !state.pets.owned[p.id]);
    let seed = state.rngSeed;
    let nextInv = consumeInventoryItem(state.inventory, item.itemId, 1);
    if (unowned.length > 0) {
      const picked = pickOne(seed, unowned);
      seed = picked.nextSeed;
      const pet = picked.value;
      col.sfx('UI_RewardBig_Pop');
      col.vfx('ef_UI_get_reward', { value: `Linh Thú: ${pet.name}` });
      return {
        state: {
          ...state,
          rngSeed: seed,
          inventory: nextInv,
          pets: {
            owned: {
              ...state.pets.owned,
              [pet.id]: { petId: pet.id, level: 1, exp: 0, star: 1 },
            },
            activePetId: state.pets.activePetId ?? pet.id,
          },
        },
        events: col.events,
        ok: true,
        message: `Ấp nở thành công Linh Thú ${pet.name}!`,
      };
    } else {
      nextInv = addItemToInventory(nextInv, 68504, 5);
      col.sfx('UI_Click_clk');
      return {
        state: { ...state, inventory: nextInv },
        events: col.events,
        ok: true,
        message: 'Đã sở hữu toàn bộ Linh Thú, chuyển hóa thành Hồn Thú Thạch x5.',
      };
    }
  }

  const recipe = ALCHEMY_RECIPES.find((r) => r.pillId === item.itemId);
  if (!recipe) {
    return { state, events: [], ok: false, message: 'Vật phẩm này không thể sử dụng trực tiếp.' };
  }

  const nextInv = consumeInventoryItem(state.inventory, item.itemId, 1);
  col.sfx('UI_TakePill_fb');

  if (recipe.effectKind === 'heal') {
    const derived = computeDerivedStats(state, nowMs);
    const healHp = Math.max(1, Math.floor(derived.hp_max * 0.35));
    const healMp = Math.max(1, Math.floor(derived.mp_max * 0.35));
    col.vfx('ef_UI_get_reward', { value: `+${healHp} HP` });
    return {
      state: {
        ...state,
        inventory: nextInv,
        combat: {
          ...state.combat,
          playerHp: Math.min(derived.hp_max, state.combat.playerHp + healHp),
          playerMp: Math.min(derived.mp_max, state.combat.playerMp + healMp),
        },
      },
      events: col.events,
      ok: true,
      message: `Sử dụng ${item.name}, hồi phục 35% Khí Huyết & Chân Nguyên.`,
    };
  }

  if (recipe.effectKind === 'arcanum_physique') {
    col.vfx('ef_UI_zdl', { value: '+25 Thể Phách' });
    return {
      state: {
        ...state,
        inventory: nextInv,
        cultivation: {
          ...state.cultivation,
          bonusPhysique: state.cultivation.bonusPhysique + 25,
        },
      },
      events: col.events,
      ok: true,
      message: `Dùng ${item.name}, tăng vĩnh viễn +25 Thể Phách!`,
    };
  }

  if (recipe.effectKind === 'arcanum_psyche') {
    col.vfx('ef_UI_zdl', { value: '+25 Tinh Thần' });
    return {
      state: {
        ...state,
        inventory: nextInv,
        cultivation: {
          ...state.cultivation,
          bonusPsyche: state.cultivation.bonusPsyche + 25,
        },
      },
      events: col.events,
      ok: true,
      message: `Dùng ${item.name}, tăng vĩnh viễn +25 Tinh Thần!`,
    };
  }

  if (recipe.effectKind === 'qi_exp') {
    const mult = TUI_KHI_DAN_QUALITY_MULT[item.quality] ?? 1;
    const primary = state.cultivation.primaryPath;
    const gain = (recipe.baseQiGain ?? 500) * mult;
    col.vfx(primary === 'ti' ? 'ef_UI_hpjingyan' : 'ef_UI_mpjingyan', { value: `+${gain}` });
    return {
      state: {
        ...state,
        inventory: nextInv,
        cultivation: {
          ...state.cultivation,
          [primary]: {
            ...state.cultivation[primary],
            exp: state.cultivation[primary].exp + gain,
          },
        },
      },
      events: col.events,
      ok: true,
      message: `Dùng ${item.name}, nhận +${gain} Tu Vi!`,
    };
  }

  // Breakthrough pill
  const targetPath = recipe.targetPath ?? state.cultivation.primaryPath;
  const pathState = state.cultivation[targetPath];
  const curStage = getStageForLevel(pathState.level).stage;
  if (recipe.targetStage && recipe.targetStage !== curStage) {
    return {
      state,
      events: [],
      ok: false,
      message: `${item.name} chỉ dùng trợ lực đột phá cảnh giới Giai ${recipe.targetStage}.`,
    };
  }

  col.vfx('ef_UI_get_reward', { value: `${item.name} +1` });
  return {
    state: {
      ...state,
      inventory: nextInv,
      cultivation: {
        ...state.cultivation,
        [targetPath]: {
          ...pathState,
          breakthroughPillsQueued: pathState.breakthroughPillsQueued + 1,
        },
      },
    },
    events: col.events,
    ok: true,
    message: `Đã chuẩn bị ${item.name} cho lần đột phá kế tiếp.`,
  };
}

export function equipInventoryItem(
  state: GameState,
  uid: string,
  nowMs: number,
  fabaoSlotIndex?: number,
): EngineActionResult {
  const item = state.inventory.find((i) => i.uid === uid);
  if (!item || item.category !== 'equip' || !item.slotType) {
    return { state, events: [], ok: false, message: 'Vật phẩm này không thể trang bị.' };
  }

  const maxPlayerLv = Math.max(state.cultivation.ti.level, state.cultivation.fa.level);
  if ((item.levelReq ?? 1) > maxPlayerLv) {
    return {
      state,
      events: [],
      ok: false,
      message: `Cần đạt cấp ${item.levelReq} mới có thể trang bị ${item.name}.`,
    };
  }

  const col = createEventCollector(nowMs);
  let nextInv = state.inventory.filter((i) => i.uid !== uid);
  const nextEquipped = {
    ...state.equipped,
    fabao: [...state.equipped.fabao],
  };

  if (item.slotType === 'fabao') {
    const unlockedSlots = CALC_CONSTANTS.fabaoSlotUnlockLevels.filter((lv) => maxPlayerLv >= lv).length;
    let targetIdx: number;
    if (fabaoSlotIndex !== undefined) {
      if (
        !Number.isInteger(fabaoSlotIndex) ||
        fabaoSlotIndex < 0 ||
        fabaoSlotIndex >= CALC_CONSTANTS.maxEquipFabaoNum
      ) {
        return { state, events: [], ok: false, message: 'Ô Pháp Bảo không hợp lệ.' };
      }
      if (fabaoSlotIndex >= unlockedSlots) {
        const reqLv = CALC_CONSTANTS.fabaoSlotUnlockLevels[fabaoSlotIndex];
        return {
          state,
          events: [],
          ok: false,
          message: `Cần đạt cấp ${reqLv} để mở ô Pháp Bảo #${fabaoSlotIndex + 1}.`,
        };
      }
      targetIdx = fabaoSlotIndex;
    } else {
      targetIdx = nextEquipped.fabao.findIndex((f, i) => i < unlockedSlots && f === null);
      if (targetIdx < 0 || targetIdx >= unlockedSlots) {
        targetIdx = 0;
      }
    }
    const prev = nextEquipped.fabao[targetIdx];
    if (prev) {
      nextInv = [...nextInv, prev];
    }
    nextEquipped.fabao[targetIdx] = item;
  } else {
    const slot: Exclude<EquipSlotType, 'fabao'> = item.slotType;
    const prev = nextEquipped[slot];
    if (prev) {
      nextInv = [...nextInv, prev];
    }
    nextEquipped[slot] = item;
  }

  const nextPre: GameState = {
    ...state,
    inventory: nextInv,
    equipped: nextEquipped,
  };
  const derived = computeDerivedStats(nextPre, nowMs);

  col.sfx('UI_ItemEquip_fb');
  col.vfx('ef_UI_zdl', { value: `${derived.combat_capacity}` });

  return {
    state: {
      ...nextPre,
      combat: {
        ...nextPre.combat,
        playerMaxHp: derived.hp_max,
        playerMaxMp: derived.mp_max,
        playerHp: Math.min(derived.hp_max, Math.max(nextPre.combat.playerHp, 1)),
        playerMp: Math.min(derived.mp_max, Math.max(nextPre.combat.playerMp, 1)),
      },
    },
    events: col.events,
    ok: true,
    message: `Đã trang bị ${item.name}!`,
  };
}

export function unequipSlot(
  state: GameState,
  slotType: EquipSlotType,
  nowMs: number,
  fabaoIndex = 0,
): EngineActionResult {
  const col = createEventCollector(nowMs);
  const nextEquipped = {
    ...state.equipped,
    fabao: [...state.equipped.fabao],
  };

  let removed: InventoryItem | null = null;
  if (slotType === 'fabao') {
    removed = nextEquipped.fabao[fabaoIndex] ?? null;
    if (removed) nextEquipped.fabao[fabaoIndex] = null;
  } else {
    removed = nextEquipped[slotType];
    nextEquipped[slotType] = null;
  }

  if (!removed) {
    return { state, events: [], ok: false, message: 'Vị trí này chưa trang bị vật phẩm.' };
  }

  const nextPre: GameState = {
    ...state,
    inventory: [...state.inventory, removed],
    equipped: nextEquipped,
  };
  const derived = computeDerivedStats(nextPre, nowMs);
  col.sfx('UI_Click_clk');

  return {
    state: {
      ...nextPre,
      combat: {
        ...nextPre.combat,
        playerMaxHp: derived.hp_max,
        playerMaxMp: derived.mp_max,
        playerHp: Math.min(derived.hp_max, nextPre.combat.playerHp),
        playerMp: Math.min(derived.mp_max, nextPre.combat.playerMp),
      },
    },
    events: col.events,
    ok: true,
    message: `Đã tháo ${removed.name}.`,
  };
}

export function sellInventoryItem(
  state: GameState,
  uid: string,
  qty = 1,
  nowMs: number,
): EngineActionResult {
  const item = state.inventory.find((i) => i.uid === uid);
  if (!item || item.quantity <= 0) {
    return { state, events: [], ok: false, message: 'Không tìm thấy vật phẩm.' };
  }
  const sellQty = Math.min(item.quantity, Math.max(1, Math.floor(qty)));
  const info = getItemInfo(item.itemId);
  const qualityBonus = FORGE_CONSTANTS.qualityStatMult[item.quality] ?? 1;
  const unitPrice = Math.max(1, Math.round(info.sellPrice * qualityBonus));
  const totalLinhThach = unitPrice * sellQty;

  const col = createEventCollector(nowMs);
  col.sfx('UI_Click_clk');

  const nextInv = state.inventory
    .map((it) => (it.uid === uid ? { ...it, quantity: it.quantity - sellQty } : it))
    .filter((it) => it.quantity > 0);

  return {
    state: {
      ...state,
      currencies: {
        ...state.currencies,
        linhThach: state.currencies.linhThach + totalLinhThach,
      },
      inventory: nextInv,
    },
    events: col.events,
    ok: true,
    message: `Đã bán ${item.name} x${sellQty}, thu về ${totalLinhThach} Linh Thạch.`,
  };
}

export function dismantleInventoryItem(
  state: GameState,
  uid: string,
  nowMs: number,
): EngineActionResult {
  const isEquipped =
    state.equipped.weapon?.uid === uid ||
    state.equipped.armor?.uid === uid ||
    state.equipped.accessory?.uid === uid ||
    state.equipped.fabao.some((fb) => fb?.uid === uid);
  if (isEquipped) {
    return { state, events: [], ok: false, message: 'Hãy tháo trang bị trước khi luyện hóa!' };
  }

  const item = state.inventory.find((i) => i.uid === uid);
  if (!item || !Number.isFinite(item.quantity) || item.quantity < 1) {
    return { state, events: [], ok: false, message: 'Không tìm thấy vật phẩm để Luyện Hóa.' };
  }
  if (item.category !== 'equip') {
    return { state, events: [], ok: false, message: 'Chỉ có thể luyện hóa trang bị / pháp bảo!' };
  }

  const col = createEventCollector(nowMs);
  const mult = FORGE_CONSTANTS.qualityStatMult[item.quality] ?? 1;
  const linhThachGain = Math.max(15, Math.round(25 * mult));
  const cpdGain = Math.max(5, Math.round(10 * mult));
  const matId = item.quality === 'white' ? 62093 : 62096;

  let nextInv = state.inventory
    .map((it) => (it.uid === uid ? { ...it, quantity: it.quantity - 1 } : it))
    .filter((it) => it.quantity > 0);
  nextInv = addItemToInventory(nextInv, matId, 2);

  col.sfx('UI_forgeNormal_fb');
  col.vfx('ef_UI_get_reward', { value: `+${linhThachGain} Linh Thạch` });

  return {
    state: {
      ...state,
      currencies: {
        ...state.currencies,
        linhThach: state.currencies.linhThach + linhThachGain,
        congPhapDiem: state.currencies.congPhapDiem + cpdGain,
      },
      inventory: nextInv,
    },
    events: col.events,
    ok: true,
    message: `Luyện Hóa ${item.name}: +${linhThachGain} Linh Thạch, +${cpdGain} Công Pháp Điểm, +2 ${getItemInfo(matId).name}.`,
  };
}
