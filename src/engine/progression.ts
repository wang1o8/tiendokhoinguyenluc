import {
  DAILY_QUESTS,
  INITIAL_MARKET_DEALS,
  SECT_LEVELS,
  SECT_SHOP_ITEMS,
  getItemInfo,
} from '../data/items';
import { CALC_CONSTANTS, STD_LEVEL_CALC } from '../data/realms';
import {
  getActiveSkillDef,
  getGubaoDef,
  getInnerSkillDef,
  getPetDef,
} from '../data/skills';
import type { GameState, MarketDeal } from '../types/game';
import { addItemToInventory, consumeInventoryItem, countInventoryItem } from './crafting';
import type { EngineActionResult } from './cultivation';
import { createEventCollector } from './eventBus';
import { computeDerivedStats } from './formulas';
import { nextInt, pickOne } from './rng';

function getMaxPlayerLevel(state: GameState): number {
  return Math.max(state.cultivation.ti.level, state.cultivation.fa.level);
}

export function learnOrUpgradeSkill(
  state: GameState,
  skillId: number,
  nowMs: number,
): EngineActionResult {
  const def = getActiveSkillDef(skillId);
  if (!def) {
    return { state, events: [], ok: false, message: 'Thần Thông không tồn tại.' };
  }
  const col = createEventCollector(nowMs);
  const maxLv = getMaxPlayerLevel(state);
  if (maxLv < def.unlockLevel) {
    col.sfx('UI_SkillUpFail');
    return {
      state,
      events: col.events,
      ok: false,
      message: `Cần đạt cấp ${def.unlockLevel} để lĩnh ngộ ${def.name}.`,
    };
  }

  const curLv = state.skills.learnedSkills[skillId] ?? 0;
  const maxSkillLv = STD_LEVEL_CALC[maxLv]?.skillMaxLevel ?? 5;
  if (curLv >= maxSkillLv) {
    col.sfx('UI_SkillUpFail');
    return {
      state,
      events: col.events,
      ok: false,
      message: `${def.name} đã đạt giới hạn cảnh giới hiện tại (Lv ${maxSkillLv}).`,
    };
  }

  const ltCost = Math.round(def.upgradeLinhThachBase * Math.pow(1.35, curLv));
  const cpdCost = Math.round(def.upgradeCongPhapDiemBase * Math.pow(1.25, curLv));

  if (state.currencies.linhThach < ltCost || state.currencies.congPhapDiem < cpdCost) {
    col.sfx('UI_SkillUpFail');
    return {
      state,
      events: col.events,
      ok: false,
      message: `Cần ${ltCost} Linh Thạch và ${cpdCost} Công Pháp Điểm.`,
    };
  }

  const nextLv = curLv + 1;
  const nextLoadout = [...state.skills.equippedLoadout];
  if (curLv === 0 && !nextLoadout.includes(skillId)) {
    const emptyIdx = nextLoadout.findIndex((id) => id === null);
    if (emptyIdx >= 0) {
      nextLoadout[emptyIdx] = skillId;
    }
  }

  col.sfx('UI_SkillUp_fb');
  col.vfx('ef_UI_zdl', { value: `${def.name} Lv.${nextLv}` });
  col.progression('skill_up', { kind: 'active', skillId, level: nextLv });

  return {
    state: {
      ...state,
      currencies: {
        ...state.currencies,
        linhThach: state.currencies.linhThach - ltCost,
        congPhapDiem: state.currencies.congPhapDiem - cpdCost,
      },
      skills: {
        ...state.skills,
        learnedSkills: {
          ...state.skills.learnedSkills,
          [skillId]: nextLv,
        },
        equippedLoadout: nextLoadout,
      },
    },
    events: col.events,
    ok: true,
    message:
      curLv === 0
        ? `Lĩnh ngộ thành công ${def.name}!`
        : `Nâng cấp ${def.name} đạt tầng ${nextLv}!`,
  };
}

export function equipSkillToSlot(
  state: GameState,
  skillId: number | null,
  slotIndex: number,
  nowMs: number,
): EngineActionResult {
  if (slotIndex < 0 || slotIndex >= 6) {
    return { state, events: [], ok: false, message: 'Vị trí kỹ năng không hợp lệ.' };
  }
  if (skillId !== null && (state.skills.learnedSkills[skillId] ?? 0) <= 0) {
    return { state, events: [], ok: false, message: 'Chưa lĩnh ngộ Thần Thông này.' };
  }

  const col = createEventCollector(nowMs);
  const nextLoadout = state.skills.equippedLoadout.map((id) =>
    skillId !== null && id === skillId ? null : id,
  );
  nextLoadout[slotIndex] = skillId;
  col.sfx('UI_Click_clk');

  return {
    state: {
      ...state,
      skills: {
        ...state.skills,
        equippedLoadout: nextLoadout,
      },
    },
    events: col.events,
    ok: true,
    message: skillId ? 'Đã trang bị Thần Thông.' : 'Đã tháo Thần Thông.',
  };
}

export function learnOrUpgradeInnerSkill(
  state: GameState,
  innerSkillId: number,
  nowMs: number,
): EngineActionResult {
  const def = getInnerSkillDef(innerSkillId);
  if (!def) {
    return { state, events: [], ok: false, message: 'Công Pháp không tồn tại.' };
  }

  const col = createEventCollector(nowMs);
  const maxLv = getMaxPlayerLevel(state);
  if (maxLv < def.reqLevel) {
    col.sfx('UI_SkillUpFail');
    return {
      state,
      events: col.events,
      ok: false,
      message: `Cần đạt cấp ${def.reqLevel} để tu luyện ${def.name}.`,
    };
  }
  if (def.prereq) {
    const preLv = state.skills.innerSkills[def.prereq.id] ?? 0;
    if (preLv < def.prereq.level) {
      col.sfx('UI_SkillUpFail');
      const preDef = getInnerSkillDef(def.prereq.id);
      return {
        state,
        events: col.events,
        ok: false,
        message: `Cần ${preDef?.name ?? 'Công Pháp trước'} đạt tầng ${def.prereq.level}.`,
      };
    }
  }

  const curLv = state.skills.innerSkills[innerSkillId] ?? 0;
  if (curLv >= def.maxLevel) {
    col.sfx('UI_SkillUpFail');
    return { state, events: col.events, ok: false, message: `${def.name} đã viên mãn.` };
  }

  if (curLv === 0) {
    const yqCount = countInventoryItem(state.inventory, 62400);
    if (state.currencies.linhThach < def.learnLinhThach || yqCount < def.learnYeuQuyet) {
      col.sfx('UI_SkillUpFail');
      return {
        state,
        events: col.events,
        ok: false,
        message: `Cần ${def.learnLinhThach} Linh Thạch${def.learnYeuQuyet > 0 ? ` và ${def.learnYeuQuyet} Yếu Quyết Công Pháp` : ''}.`,
      };
    }

    const nextInv =
      def.learnYeuQuyet > 0
        ? consumeInventoryItem(state.inventory, 62400, def.learnYeuQuyet)
        : state.inventory;

    const nextPre: GameState = {
      ...state,
      currencies: {
        ...state.currencies,
        linhThach: state.currencies.linhThach - def.learnLinhThach,
      },
      inventory: nextInv,
      skills: {
        ...state.skills,
        innerSkills: {
          ...state.skills.innerSkills,
          [innerSkillId]: 1,
        },
      },
    };
    const derived = computeDerivedStats(nextPre, nowMs);

    col.sfx('UI_gongfaLevelUp_1');
    col.vfx('ef_UI_innerskill', { value: `${def.name} Tầng 1` });
    col.vfx('ef_UI_zdl', { value: `${derived.combat_capacity}` });
    col.progression('skill_up', { kind: 'inner', innerSkillId, level: 1 });

    return {
      state: {
        ...nextPre,
        combat: {
          ...nextPre.combat,
          playerMaxHp: derived.hp_max,
          playerMaxMp: derived.mp_max,
        },
      },
      events: col.events,
      ok: true,
      message: `Lĩnh ngộ thành công Công Pháp ${def.name}!`,
    };
  }

  const cpdCost = def.upgradeCongPhapDiemBase * curLv;
  if (state.currencies.congPhapDiem < cpdCost) {
    col.sfx('UI_SkillUpFail');
    return {
      state,
      events: col.events,
      ok: false,
      message: `Cần ${cpdCost} Công Pháp Điểm để đột phá tầng kế.`,
    };
  }

  const nextLv = curLv + 1;
  const nextPre: GameState = {
    ...state,
    currencies: {
      ...state.currencies,
      congPhapDiem: state.currencies.congPhapDiem - cpdCost,
    },
    skills: {
      ...state.skills,
      innerSkills: {
        ...state.skills.innerSkills,
        [innerSkillId]: nextLv,
      },
    },
  };
  const derived = computeDerivedStats(nextPre, nowMs);

  col.sfx(`UI_gongfaLevelUp_${Math.min(10, nextLv)}`);
  col.vfx('ef_UI_innerskill', { value: `${def.name} Tầng ${nextLv}` });
  col.vfx('ef_UI_zdl', { value: `${derived.combat_capacity}` });
  col.progression('skill_up', { kind: 'inner', innerSkillId, level: nextLv });

  return {
    state: {
      ...nextPre,
      combat: {
        ...nextPre.combat,
        playerMaxHp: derived.hp_max,
        playerMaxMp: derived.mp_max,
      },
    },
    events: col.events,
    ok: true,
    message: `Công Pháp ${def.name} đột phá Tầng ${nextLv}!`,
  };
}

export function unlockPet(
  state: GameState,
  petId: number,
  nowMs: number,
): EngineActionResult {
  const def = getPetDef(petId);
  if (!def) {
    return { state, events: [], ok: false, message: 'Linh Thú không tồn tại.' };
  }
  if (state.pets.owned[petId]) {
    return { state, events: [], ok: false, message: `Đã sở hữu ${def.name}.` };
  }
  const stones = countInventoryItem(state.inventory, 68504);
  if (stones < def.unlockStoneCost) {
    return {
      state,
      events: [],
      ok: false,
      message: `Cần ${def.unlockStoneCost} Hồn Thú Thạch để chiêu mộ ${def.name}.`,
    };
  }

  const col = createEventCollector(nowMs);
  const nextInv = consumeInventoryItem(state.inventory, 68504, def.unlockStoneCost);
  col.sfx('UI_RewardBig_Pop');
  col.vfx('ef_UI_zdl', { value: def.name });

  return {
    state: {
      ...state,
      inventory: nextInv,
      pets: {
        owned: {
          ...state.pets.owned,
          [petId]: { petId, level: 1, exp: 0, star: 1 },
        },
        activePetId: state.pets.activePetId ?? petId,
      },
    },
    events: col.events,
    ok: true,
    message: `Chiêu mộ thành công Linh Thú ${def.name}!`,
  };
}

export function feedPet(
  state: GameState,
  petId: number,
  useStone: boolean,
  nowMs: number,
): EngineActionResult {
  const owned = state.pets.owned[petId];
  const def = getPetDef(petId);
  if (!owned || !def) {
    return { state, events: [], ok: false, message: 'Chưa sở hữu Linh Thú này.' };
  }

  const col = createEventCollector(nowMs);
  let nextInv = state.inventory;
  let nextLt = state.currencies.linhThach;
  let expGain = 0;

  if (useStone) {
    if (countInventoryItem(state.inventory, 68504) < 1) {
      return { state, events: [], ok: false, message: 'Không có Hồn Thú Thạch.' };
    }
    nextInv = consumeInventoryItem(state.inventory, 68504, 1);
    expGain = 100;
  } else {
    const cost = 200 * owned.level;
    if (nextLt < cost) {
      return { state, events: [], ok: false, message: `Cần ${cost} Linh Thạch để bồi dưỡng.` };
    }
    nextLt -= cost;
    expGain = 40;
  }

  let level = owned.level;
  let exp = owned.exp + expGain;
  while (level < 50) {
    const req = 60 * level;
    if (exp >= req) {
      exp -= req;
      level += 1;
    } else {
      break;
    }
  }
  const star = Math.min(5, 1 + Math.floor((level - 1) / 5));

  col.sfx('UI_Click_clk');
  col.vfx('ef_UI_zdl', { value: `${def.name} Lv.${level}` });

  return {
    state: {
      ...state,
      currencies: { ...state.currencies, linhThach: nextLt },
      inventory: nextInv,
      pets: {
        ...state.pets,
        owned: {
          ...state.pets.owned,
          [petId]: { ...owned, level, exp, star },
        },
      },
    },
    events: col.events,
    ok: true,
    message: `Bồi dưỡng ${def.name}: +${expGain} EXP (Lv.${level}).`,
  };
}

export function setActivePet(
  state: GameState,
  petId: number | null,
  nowMs: number,
): EngineActionResult {
  if (petId !== null && !state.pets.owned[petId]) {
    return { state, events: [], ok: false, message: 'Chưa sở hữu Linh Thú này.' };
  }
  const col = createEventCollector(nowMs);
  col.sfx('UI_Click_clk');
  return {
    state: {
      ...state,
      pets: {
        ...state.pets,
        activePetId: petId,
      },
    },
    events: col.events,
    ok: true,
    message: petId ? `Đã xuất chiến ${getPetDef(petId)?.name ?? 'Linh Thú'}.` : 'Đã thu hồi Linh Thú.',
  };
}

export function acquireGubao(
  state: GameState,
  gubaoId: number,
  nowMs: number,
): EngineActionResult {
  const def = getGubaoDef(gubaoId);
  if (!def) {
    return { state, events: [], ok: false, message: 'Cổ Bảo không tồn tại.' };
  }
  const curStar = state.relics.owned[gubaoId] ?? 0;
  if (curStar >= 5) {
    return { state, events: [], ok: false, message: `${def.name} đã đạt cấp tối đa (5 sao).` };
  }

  const cost = curStar === 0 ? def.acquireCostCoDuyen : def.acquireCostCoDuyen * curStar;
  if (state.currencies.coDuyen < cost) {
    return { state, events: [], ok: false, message: `Cần ${cost} Cơ Duyên.` };
  }

  const col = createEventCollector(nowMs);
  const nextStar = curStar + 1;
  const maxLv = getMaxPlayerLevel(state);
  const unlockedSlots = CALC_CONSTANTS.gubaoSlotUnlockLevels.filter((lv) => maxLv >= lv).length;
  const nextEquipped = [...state.relics.equipped];

  if (curStar === 0 && unlockedSlots > 0 && !nextEquipped.includes(gubaoId)) {
    const emptyIdx = nextEquipped.findIndex((id, idx) => idx < unlockedSlots && id === null);
    if (emptyIdx >= 0) nextEquipped[emptyIdx] = gubaoId;
  }

  col.sfx(curStar === 0 ? 'UI_RewardBig_Pop' : 'UI_Click_clk');
  col.vfx('ef_UI_zdl', { value: `${def.name} ★${nextStar}` });

  return {
    state: {
      ...state,
      currencies: {
        ...state.currencies,
        coDuyen: state.currencies.coDuyen - cost,
      },
      relics: {
        owned: {
          ...state.relics.owned,
          [gubaoId]: nextStar,
        },
        equipped: nextEquipped,
      },
    },
    events: col.events,
    ok: true,
    message:
      curStar === 0
        ? `Thu nhận Cổ Bảo ${def.name}!`
        : `Tăng sao ${def.name} lên ${nextStar} sao!`,
  };
}

export function equipGubao(
  state: GameState,
  gubaoId: number | null,
  slotIndex: number,
  nowMs: number,
): EngineActionResult {
  if (slotIndex < 0 || slotIndex >= CALC_CONSTANTS.maxEquipGubaoNum) {
    return { state, events: [], ok: false, message: 'Vị trí Cổ Bảo không hợp lệ.' };
  }
  const reqLv = CALC_CONSTANTS.gubaoSlotUnlockLevels[slotIndex];
  const maxLv = getMaxPlayerLevel(state);
  if (maxLv < reqLv) {
    return {
      state,
      events: [],
      ok: false,
      message: `Cần đạt cấp ${reqLv} để mở ô Cổ Bảo #${slotIndex + 1}.`,
    };
  }
  if (gubaoId !== null && !(state.relics.owned[gubaoId] > 0)) {
    return { state, events: [], ok: false, message: 'Chưa sở hữu Cổ Bảo này.' };
  }

  const col = createEventCollector(nowMs);
  const nextEquipped = state.relics.equipped.map((id) =>
    gubaoId !== null && id === gubaoId ? null : id,
  );
  nextEquipped[slotIndex] = gubaoId;
  col.sfx('UI_ItemEquip_fb');
  col.vfx('ef_UI_zdl');

  return {
    state: {
      ...state,
      relics: {
        ...state.relics,
        equipped: nextEquipped,
      },
    },
    events: col.events,
    ok: true,
    message: gubaoId ? `Đã trang bị ${getGubaoDef(gubaoId)?.name ?? 'Cổ Bảo'}.` : 'Đã tháo Cổ Bảo.',
  };
}

export function donateSect(
  state: GameState,
  mode: 'lt' | 'cd',
  nowMs: number,
): EngineActionResult {
  const col = createEventCollector(nowMs);
  let nextLt = state.currencies.linhThach;
  let nextCd = state.currencies.coDuyen;
  let expAdd = 0;
  let contribAdd = 0;
  let suVuAdd = 0;

  if (mode === 'lt') {
    if (nextLt < 200) {
      return { state, events: [], ok: false, message: 'Cần 200 Linh Thạch để Đóng góp.' };
    }
    nextLt -= 200;
    expAdd = 30;
    contribAdd = 30;
    suVuAdd = 1;
  } else {
    if (nextCd < 20) {
      return { state, events: [], ok: false, message: 'Cần 20 Cơ Duyên để Đóng góp.' };
    }
    nextCd -= 20;
    expAdd = 100;
    contribAdd = 100;
    suVuAdd = 2;
  }

  let sectLevel = state.sect.sectLevel;
  let sectExp = state.sect.sectExp + expAdd;
  while (sectLevel < SECT_LEVELS.length) {
    const def = SECT_LEVELS.find((s) => s.level === sectLevel);
    if (def && sectExp >= def.expRequired) {
      sectExp -= def.expRequired;
      sectLevel += 1;
    } else {
      break;
    }
  }

  col.sfx('UI_Click_clk');
  col.vfx('ef_UI_get_reward', { value: `+${contribAdd} Cống Hiến` });

  return {
    state: {
      ...state,
      currencies: {
        ...state.currencies,
        linhThach: nextLt,
        coDuyen: nextCd,
        sectContribution: state.currencies.sectContribution + contribAdd,
        suVuLenh: state.currencies.suVuLenh + suVuAdd,
      },
      sect: {
        ...state.sect,
        sectLevel,
        sectExp,
        dailyDonations: state.sect.dailyDonations + 1,
      },
    },
    events: col.events,
    ok: true,
    message: `Đóng góp Tông Môn: +${contribAdd} Cống Hiến, +${suVuAdd} Sự Vụ Lệnh!`,
  };
}

export function buySectShopItem(
  state: GameState,
  shopItemId: number,
  nowMs: number,
): EngineActionResult {
  const item = SECT_SHOP_ITEMS.find((i) => i.id === shopItemId);
  if (!item) {
    return { state, events: [], ok: false, message: 'Vật phẩm Tàng Kinh Các không tồn tại.' };
  }
  if (state.sect.sectLevel < item.reqSectLevel) {
    return {
      state,
      events: [],
      ok: false,
      message: `Cần Tông Môn cấp ${item.reqSectLevel} để đổi ${item.name}.`,
    };
  }
  if (
    state.currencies.sectContribution < item.costContribution ||
    state.currencies.suVuLenh < item.costSuVuLenh
  ) {
    return { state, events: [], ok: false, message: 'Không đủ Cống Hiến hoặc Sự Vụ Lệnh.' };
  }

  const col = createEventCollector(nowMs);
  const nextInv = addItemToInventory(state.inventory, item.itemId, item.quantity);

  col.sfx('UI_Click_clk');
  col.vfx('ef_UI_get_reward', { value: `${item.name} x${item.quantity}` });

  return {
    state: {
      ...state,
      currencies: {
        ...state.currencies,
        sectContribution: state.currencies.sectContribution - item.costContribution,
        suVuLenh: state.currencies.suVuLenh - item.costSuVuLenh,
      },
      inventory: nextInv,
      sect: {
        ...state.sect,
        boughtShopIds: [...state.sect.boughtShopIds, item.id],
      },
    },
    events: col.events,
    ok: true,
    message: `Đã đổi ${item.name} x${item.quantity} tại Tàng Kinh Các!`,
  };
}

const MARKET_POOL: Array<Omit<MarketDeal, 'id' | 'purchased'>> = [
  { itemId: 62097, name: 'Thanh Linh Thảo', quality: 'white', quantity: 5, currency: 'linh_thach', price: 80, discountPct: 20 },
  { itemId: 62106, name: 'Huyễn Lung Thảo', quality: 'green', quantity: 5, currency: 'linh_thach', price: 320, discountPct: 15 },
  { itemId: 62118, name: 'Linh Tủy Chi', quality: 'blue', quantity: 4, currency: 'linh_thach', price: 850 },
  { itemId: 64901, name: 'Hạt Thanh Linh Thảo', quality: 'white', quantity: 3, currency: 'linh_thach', price: 60 },
  { itemId: 64902, name: 'Hạt Huyễn Lung Thảo', quality: 'green', quantity: 3, currency: 'linh_thach', price: 180 },
  { itemId: 62096, name: 'Tử Hà Thiết', quality: 'green', quantity: 6, currency: 'linh_thach', price: 240 },
  { itemId: 62098, name: 'Linh Thạch Khoáng', quality: 'green', quantity: 4, currency: 'linh_thach', price: 290 },
  { itemId: 68504, name: 'Hồn Thú Thạch', quality: 'blue', quantity: 3, currency: 'co_duyen', price: 30 },
  { itemId: 62400, name: 'Yếu Quyết Công Pháp', quality: 'blue', quantity: 1, currency: 'co_duyen', price: 40 },
  { itemId: 68507, name: 'Trứng Linh Thú', quality: 'purple', quantity: 1, currency: 'co_duyen', price: 90 },
  { itemId: 62224, name: 'Huyền Tinh Thạch', quality: 'orange', quantity: 2, currency: 'thien_co_thach', price: 10, discountPct: 30 },
];

export function refreshMarket(state: GameState, nowMs: number): EngineActionResult {
  const refreshCost = state.market.refreshCount === 0 ? 0 : 50;
  if (state.currencies.linhThach < refreshCost) {
    return { state, events: [], ok: false, message: `Cần ${refreshCost} Linh Thạch để Làm mới Thiên Cơ Các.` };
  }

  const col = createEventCollector(nowMs);
  let seed = state.rngSeed;
  const nextDeals: MarketDeal[] = [];

  for (let i = 0; i < 6; i++) {
    const picked = pickOne(seed, MARKET_POOL);
    seed = picked.nextSeed;
    const disc = nextInt(seed, 0, 2);
    seed = disc.nextSeed;
    const template = picked.value;
    const discountPct = disc.value === 2 ? 20 : template.discountPct;
    const price = discountPct ? Math.max(1, Math.round(template.price * (1 - discountPct / 100))) : template.price;
    nextDeals.push({
      ...template,
      id: `deal_${state.market.refreshCount + 1}_${i}`,
      price,
      discountPct,
      purchased: false,
    });
  }

  col.sfx('UI_Click_clk');

  return {
    state: {
      ...state,
      rngSeed: seed,
      currencies: {
        ...state.currencies,
        linhThach: state.currencies.linhThach - refreshCost,
      },
      market: {
        deals: nextDeals.length > 0 ? nextDeals : INITIAL_MARKET_DEALS,
        refreshCount: state.market.refreshCount + 1,
        lastRefreshAt: nowMs,
      },
    },
    events: col.events,
    ok: true,
    message: 'Thiên Cơ Các đã làm mới danh mục bảo vật!',
  };
}

export function buyMarketDeal(
  state: GameState,
  dealId: string,
  nowMs: number,
): EngineActionResult {
  const deal = state.market.deals.find((d) => d.id === dealId);
  if (!deal || deal.purchased) {
    return { state, events: [], ok: false, message: 'Món hàng này đã bán hoặc không tồn tại.' };
  }

  const cur = state.currencies;
  if (deal.currency === 'linh_thach' && cur.linhThach < deal.price) {
    return { state, events: [], ok: false, message: 'Không đủ Linh Thạch.' };
  }
  if (deal.currency === 'co_duyen' && cur.coDuyen < deal.price) {
    return { state, events: [], ok: false, message: 'Không đủ Cơ Duyên.' };
  }
  if (deal.currency === 'thien_co_thach' && cur.thienCoThach < deal.price) {
    return { state, events: [], ok: false, message: 'Không đủ Thiên Cơ Thạch.' };
  }

  const col = createEventCollector(nowMs);
  const nextCurrencies = { ...cur };
  if (deal.currency === 'linh_thach') nextCurrencies.linhThach -= deal.price;
  else if (deal.currency === 'co_duyen') nextCurrencies.coDuyen -= deal.price;
  else nextCurrencies.thienCoThach -= deal.price;

  const nextInv = addItemToInventory(state.inventory, deal.itemId, deal.quantity, {
    name: deal.name,
    quality: deal.quality,
  });

  col.sfx('UI_Click_clk');
  col.vfx('ef_UI_get_reward', { value: `${deal.name} x${deal.quantity}` });

  return {
    state: {
      ...state,
      currencies: nextCurrencies,
      inventory: nextInv,
      market: {
        ...state.market,
        deals: state.market.deals.map((d) =>
          d.id === dealId ? { ...d, purchased: true } : d,
        ),
      },
    },
    events: col.events,
    ok: true,
    message: `Mua thành công ${deal.name} x${deal.quantity} (${getItemInfo(deal.itemId).name})!`,
  };
}

export function claimQuest(
  state: GameState,
  questId: string,
  nowMs: number,
): EngineActionResult {
  const quest = DAILY_QUESTS.find((q) => q.id === questId);
  if (!quest) {
    return { state, events: [], ok: false, message: 'Nhiệm vụ không tồn tại.' };
  }
  if (state.quests.claimedIds.includes(questId)) {
    return { state, events: [], ok: false, message: 'Nhiệm vụ này đã nhận thưởng.' };
  }
  const progress = state.quests[quest.metric];
  if (progress < quest.target) {
    return { state, events: [], ok: false, message: 'Chưa hoàn thành mục tiêu nhiệm vụ.' };
  }

  const col = createEventCollector(nowMs);
  col.sfx('UI_RewardBig_Pop');
  col.vfx('ef_UI_get_reward', { value: `+${quest.rewardLinhThach} Linh Thạch` });

  return {
    state: {
      ...state,
      currencies: {
        ...state.currencies,
        linhThach: state.currencies.linhThach + quest.rewardLinhThach,
        coDuyen: state.currencies.coDuyen + quest.rewardCoDuyen,
        congPhapDiem: state.currencies.congPhapDiem + quest.rewardCongPhapDiem,
      },
      quests: {
        ...state.quests,
        claimedIds: [...state.quests.claimedIds, questId],
      },
    },
    events: col.events,
    ok: true,
    message: `Nhận thưởng nhiệm vụ "${quest.title}": +${quest.rewardLinhThach} Linh Thạch, +${quest.rewardCoDuyen} Cơ Duyên!`,
  };
}
