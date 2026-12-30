import type {
  CraftQuality,
  CultivationPath,
  EquipSlotType,
  ItemCategory,
  MarketDeal,
  PillEffectKind,
  QualityTier,
  StatModifiers,
} from '../types/game';
import { STD_BASE_LEVEL_ATTRIBS, STD_LEVEL_CALC } from './realms';

export interface ItemDef {
  id: number;
  name: string;
  category: ItemCategory;
  quality: QualityTier;
  sellPrice: number;
  description: string;
  growTimeSec?: number;
  outputItemId?: number;
  outputQty?: number;
}

export interface AlchemyRecipeDef {
  id: number;
  pillId: number;
  name: string;
  quality: QualityTier;
  rank: number;
  failRatePct: number;
  effectKind: PillEffectKind;
  targetPath?: CultivationPath;
  targetStage?: number;
  materials: Array<{ itemId: number; count: number }>;
  linhThachCost: number;
  baseQiGain?: number;
  description: string;
}

export interface ForgeRecipeDef {
  recipeId: number;
  equipId: number;
  name: string;
  slotType: EquipSlotType;
  rank: number;
  tierLevel: number;
  pathReq: CultivationPath | 'both';
  materials: Array<{ itemId: number; count: number }>;
  linhThachCost: number;
  baseStats: StatModifiers;
  description: string;
}

export interface TempleStageDef {
  id: number;
  name: string;
  reqLevel: number;
  recPower: number;
  bossLevel: number;
  mobName: string;
  bossName: string;
  drops: number[];
  linhThachPerKill: number;
  expBonusPerKill: number;
}

export interface TowerFloorConfig {
  floor: number;
  level: number;
  bossName: string;
  hp: number;
  atk: number;
  def: number;
  hit: number;
  dodge: number;
  crit: number;
  critRes: number;
  rewardLinhThach: number;
  rewardCoDuyen: number;
  rewardCongPhapDiem: number;
}

export interface SectLevelDef {
  level: number;
  name: string;
  expRequired: number;
  qiBonusPct: number;
  attackBonusPct: number;
}

export interface SectShopItemDef {
  id: number;
  itemId: number;
  name: string;
  quality: QualityTier;
  quantity: number;
  costContribution: number;
  costSuVuLenh: number;
  reqSectLevel: number;
  description: string;
}

export interface DailyQuestDef {
  id: string;
  title: string;
  metric: 'cultivateTicks' | 'yunqiUsed' | 'pillsCrafted' | 'itemsForged' | 'enemiesSlain' | 'herbsHarvested';
  target: number;
  rewardLinhThach: number;
  rewardCoDuyen: number;
  rewardCongPhapDiem: number;
}

export const ITEMS_CATALOG: Record<number, ItemDef> = {
  62092: {
    id: 62092,
    name: 'Lông Thú',
    category: 'material',
    quality: 'white',
    sellPrice: 5,
    description: 'Da lông yêu thú bậc thấp, dùng để luyện chế pháp khí sơ cấp.',
  },
  62093: {
    id: 62093,
    name: 'Mảnh Sắt',
    category: 'material',
    quality: 'white',
    sellPrice: 5,
    description: 'Mảnh tinh thiết thô sơ rơi tại Dã Lang Cốc.',
  },
  62094: {
    id: 62094,
    name: 'Da Gấu',
    category: 'material',
    quality: 'white',
    sellPrice: 8,
    description: 'Da gấu dày chắc, nguyên liệu chính chế tạo giáp hộ thân.',
  },
  62096: {
    id: 62096,
    name: 'Tử Hà Thiết',
    category: 'material',
    quality: 'green',
    sellPrice: 35,
    description: 'Khoáng thạch ánh tử hà, rèn pháp khí Nhị Giai.',
  },
  62097: {
    id: 62097,
    name: 'Thanh Linh Thảo',
    category: 'herb',
    quality: 'white',
    sellPrice: 12,
    description: 'Linh thảo cơ bản dùng luyện Thông Khí Đan, Thông Mạch Tán và Hồi Linh Đan.',
  },
  62098: {
    id: 62098,
    name: 'Linh Thạch Khoáng',
    category: 'material',
    quality: 'green',
    sellPrice: 60,
    description: 'Tinh khoáng chứa linh khí đậm đặc dùng luyện Pháp Bảo.',
  },
  62106: {
    id: 62106,
    name: 'Huyễn Lung Thảo',
    category: 'herb',
    quality: 'green',
    sellPrice: 55,
    description: 'Linh thảo Tam Giai dùng luyện Kim Nguyên Đan và Luyện Phủ Tán.',
  },
  62118: {
    id: 62118,
    name: 'Linh Tủy Chi',
    category: 'herb',
    quality: 'blue',
    sellPrice: 180,
    description: 'Linh chi ngàn năm ngưng tụ tinh hoa, luyện Nguyên Anh Đan.',
  },
  62127: {
    id: 62127,
    name: 'Tử Diệp Thảo',
    category: 'herb',
    quality: 'purple',
    sellPrice: 450,
    description: 'Dược thảo quý hiếm bậc cao dùng cho đan dược Hóa Thần trở lên.',
  },
  62188: {
    id: 62188,
    name: 'Tim Bóng Ma',
    category: 'material',
    quality: 'purple',
    sellPrice: 650,
    description: 'Hạch tâm âm u từ Bí Cảnh Ẩn Ma Uyên.',
  },
  62224: {
    id: 62224,
    name: 'Huyền Tinh Thạch',
    category: 'material',
    quality: 'orange',
    sellPrice: 1200,
    description: 'Thần thạch tinh thuần dùng rèn trang bị cao giai.',
  },
  64901: {
    id: 64901,
    name: 'Hạt Thanh Linh Thảo',
    category: 'seed',
    quality: 'white',
    sellPrice: 10,
    growTimeSec: 30,
    outputItemId: 62097,
    outputQty: 3,
    description: 'Gieo trồng tại Vườn Thuốc, 30 giây thu hoạch 3 Thanh Linh Thảo.',
  },
  64902: {
    id: 64902,
    name: 'Hạt Huyễn Lung Thảo',
    category: 'seed',
    quality: 'green',
    sellPrice: 45,
    growTimeSec: 120,
    outputItemId: 62106,
    outputQty: 3,
    description: 'Gieo trồng tại Vườn Thuốc, 120 giây thu hoạch 3 Huyễn Lung Thảo.',
  },
  64903: {
    id: 64903,
    name: 'Hạt Linh Tủy Chi',
    category: 'seed',
    quality: 'blue',
    sellPrice: 140,
    growTimeSec: 300,
    outputItemId: 62118,
    outputQty: 3,
    description: 'Gieo trồng tại Vườn Thuốc, 300 giây thu hoạch 3 Linh Tủy Chi.',
  },
  68504: {
    id: 68504,
    name: 'Hồn Thú Thạch',
    category: 'pet_item',
    quality: 'blue',
    sellPrice: 150,
    description: 'Dùng nuôi dưỡng và nâng cấp Linh Thú.',
  },
  68507: {
    id: 68507,
    name: 'Trứng Linh Thú',
    category: 'pet_item',
    quality: 'purple',
    sellPrice: 800,
    description: 'Ấp nở Linh Thú đồng hành trên tiên lộ.',
  },
  62400: {
    id: 62400,
    name: 'Yếu Quyết Công Pháp',
    category: 'book',
    quality: 'blue',
    sellPrice: 200,
    description: 'Tâm pháp bí lục dùng lĩnh ngộ Công Pháp mới.',
  },
  65010: {
    id: 65010,
    name: 'Thiên Cơ Thạch',
    category: 'token',
    quality: 'purple',
    sellPrice: 250,
    description: 'Bảo thạch hiếm dùng giao dịch tại Thiên Cơ Các.',
  },
  65014: {
    id: 65014,
    name: 'Sự Vụ Lệnh',
    category: 'token',
    quality: 'green',
    sellPrice: 80,
    description: 'Lệnh bài tông môn đổi vật phẩm tại Tàng Kinh Các.',
  },
};

export const ALCHEMY_RECIPES: AlchemyRecipeDef[] = [
  {
    id: 1,
    pillId: 63201,
    name: 'Thông Khí Đan',
    quality: 'white',
    rank: 2,
    failRatePct: 20,
    effectKind: 'breakthrough',
    targetPath: 'fa',
    targetStage: 2,
    materials: [{ itemId: 62097, count: 4 }],
    linhThachCost: 150,
    description: 'Tăng tỷ lệ đột phá cảnh giới Thông Khí (Tu Pháp).',
  },
  {
    id: 2,
    pillId: 63251,
    name: 'Thông Mạch Tán',
    quality: 'white',
    rank: 2,
    failRatePct: 20,
    effectKind: 'breakthrough',
    targetPath: 'ti',
    targetStage: 2,
    materials: [{ itemId: 62097, count: 4 }],
    linhThachCost: 150,
    description: 'Tăng tỷ lệ đột phá cảnh giới Thông Mạch (Luyện Thể).',
  },
  {
    id: 3,
    pillId: 63202,
    name: 'Trúc Cơ Đan',
    quality: 'green',
    rank: 2,
    failRatePct: 30,
    effectKind: 'breakthrough',
    targetPath: 'fa',
    targetStage: 3,
    materials: [{ itemId: 62097, count: 12 }],
    linhThachCost: 1200,
    description: 'Tăng tỷ lệ đột phá Trúc Cơ và giảm tổn thất khi thất bại.',
  },
  {
    id: 4,
    pillId: 63252,
    name: 'Đoàn Cốt Tán',
    quality: 'green',
    rank: 2,
    failRatePct: 30,
    effectKind: 'breakthrough',
    targetPath: 'ti',
    targetStage: 3,
    materials: [{ itemId: 62097, count: 12 }],
    linhThachCost: 1200,
    description: 'Tăng tỷ lệ đột phá Đoàn Cốt và giảm tổn thất khi thất bại.',
  },
  {
    id: 5,
    pillId: 63203,
    name: 'Kim Nguyên Đan',
    quality: 'blue',
    rank: 3,
    failRatePct: 40,
    effectKind: 'breakthrough',
    targetPath: 'fa',
    targetStage: 4,
    materials: [{ itemId: 62106, count: 24 }],
    linhThachCost: 6000,
    description: 'Hỗ trợ kết đan thành công, tăng tỷ lệ đột phá Kết Đan.',
  },
  {
    id: 6,
    pillId: 63253,
    name: 'Luyện Phủ Tán',
    quality: 'blue',
    rank: 3,
    failRatePct: 40,
    effectKind: 'breakthrough',
    targetPath: 'ti',
    targetStage: 4,
    materials: [{ itemId: 62106, count: 24 }],
    linhThachCost: 6000,
    description: 'Tôi luyện ngũ phủ, tăng tỷ lệ đột phá Luyện Phủ.',
  },
  {
    id: 7,
    pillId: 63204,
    name: 'Nguyên Anh Đan',
    quality: 'purple',
    rank: 4,
    failRatePct: 50,
    effectKind: 'breakthrough',
    targetPath: 'fa',
    targetStage: 5,
    materials: [{ itemId: 62118, count: 50 }],
    linhThachCost: 20000,
    description: 'Trợ lực ngưng kết Nguyên Anh.',
  },
  {
    id: 8,
    pillId: 63254,
    name: 'Nguyên Võ Tán',
    quality: 'purple',
    rank: 4,
    failRatePct: 50,
    effectKind: 'breakthrough',
    targetPath: 'ti',
    targetStage: 5,
    materials: [{ itemId: 62118, count: 50 }],
    linhThachCost: 20000,
    description: 'Trợ lực đột phá cảnh giới Nguyên Võ.',
  },
  {
    id: 9,
    pillId: 63205,
    name: 'Hóa Thần Đan',
    quality: 'orange',
    rank: 5,
    failRatePct: 60,
    effectKind: 'breakthrough',
    targetPath: 'fa',
    targetStage: 6,
    materials: [{ itemId: 62127, count: 108 }],
    linhThachCost: 75000,
    description: 'Linh đan thượng hạng trợ lực đột phá Hóa Thần.',
  },
  {
    id: 10,
    pillId: 63255,
    name: 'Thần Lực Tán',
    quality: 'orange',
    rank: 5,
    failRatePct: 60,
    effectKind: 'breakthrough',
    targetPath: 'ti',
    targetStage: 6,
    materials: [{ itemId: 62127, count: 108 }],
    linhThachCost: 75000,
    description: 'Dược tán thượng hạng trợ lực đột phá Thần Lực.',
  },
  {
    id: 11,
    pillId: 63206,
    name: 'Phản Hư Đan',
    quality: 'orange',
    rank: 6,
    failRatePct: 70,
    effectKind: 'breakthrough',
    targetPath: 'fa',
    targetStage: 7,
    materials: [{ itemId: 62127, count: 200 }],
    linhThachCost: 180000,
    description: 'Trợ lực đột phá cảnh giới Phản Hư.',
  },
  {
    id: 12,
    pillId: 63256,
    name: 'Phá Hư Tán',
    quality: 'orange',
    rank: 6,
    failRatePct: 70,
    effectKind: 'breakthrough',
    targetPath: 'ti',
    targetStage: 7,
    materials: [{ itemId: 62127, count: 200 }],
    linhThachCost: 180000,
    description: 'Trợ lực đột phá cảnh giới Phá Hư.',
  },
  {
    id: 13,
    pillId: 63207,
    name: 'Hợp Thể Đan',
    quality: 'orange',
    rank: 7,
    failRatePct: 70,
    effectKind: 'breakthrough',
    targetPath: 'fa',
    targetStage: 8,
    materials: [{ itemId: 62127, count: 200 }],
    linhThachCost: 350000,
    description: 'Trợ lực đột phá cảnh giới Hợp Thể.',
  },
  {
    id: 14,
    pillId: 63257,
    name: 'Hỗn Nguyên Tán',
    quality: 'orange',
    rank: 7,
    failRatePct: 70,
    effectKind: 'breakthrough',
    targetPath: 'ti',
    targetStage: 8,
    materials: [{ itemId: 62127, count: 200 }],
    linhThachCost: 350000,
    description: 'Trợ lực đột phá cảnh giới Hỗn Nguyên.',
  },
  {
    id: 15,
    pillId: 63208,
    name: 'Đại Thừa Đan',
    quality: 'orange',
    rank: 8,
    failRatePct: 70,
    effectKind: 'breakthrough',
    targetPath: 'fa',
    targetStage: 9,
    materials: [{ itemId: 62127, count: 200 }],
    linhThachCost: 650000,
    description: 'Trợ lực đột phá cảnh giới Đại Thừa.',
  },
  {
    id: 16,
    pillId: 63258,
    name: 'Đại Thành Tán',
    quality: 'orange',
    rank: 8,
    failRatePct: 70,
    effectKind: 'breakthrough',
    targetPath: 'ti',
    targetStage: 9,
    materials: [{ itemId: 62127, count: 200 }],
    linhThachCost: 650000,
    description: 'Trợ lực đột phá cảnh giới Đại Thành.',
  },
  {
    id: 17,
    pillId: 63209,
    name: 'Độ Kiếp Đan',
    quality: 'orange',
    rank: 9,
    failRatePct: 70,
    effectKind: 'breakthrough',
    targetPath: 'fa',
    targetStage: 10,
    materials: [{ itemId: 62127, count: 200 }],
    linhThachCost: 1200000,
    description: 'Thần đan trợ lực Độ Kiếp Phi Thăng.',
  },
  {
    id: 18,
    pillId: 63259,
    name: 'Niết Bàn Tán',
    quality: 'orange',
    rank: 9,
    failRatePct: 70,
    effectKind: 'breakthrough',
    targetPath: 'ti',
    targetStage: 10,
    materials: [{ itemId: 62127, count: 200 }],
    linhThachCost: 1200000,
    description: 'Thần tán trợ lực Niết Bàn Phi Thăng.',
  },
  {
    id: 19,
    pillId: 63801,
    name: 'Hồi Linh Đan',
    quality: 'green',
    rank: 1,
    failRatePct: 10,
    effectKind: 'heal',
    materials: [{ itemId: 62097, count: 2 }],
    linhThachCost: 50,
    description: 'Hồi phục ngay 35% Khí Huyết và Chân Nguyên trong chiến đấu (CD 20s).',
  },
  {
    id: 20,
    pillId: 63811,
    name: 'Xích Huyết Tán',
    quality: 'blue',
    rank: 2,
    failRatePct: 25,
    effectKind: 'arcanum_physique',
    materials: [{ itemId: 62097, count: 8 }],
    linhThachCost: 500,
    description: 'Bí dược gia tăng vĩnh viễn +25 Thể Phách.',
  },
  {
    id: 21,
    pillId: 63901,
    name: 'Tụ Khí Đan',
    quality: 'white',
    rank: 1,
    failRatePct: 15,
    effectKind: 'qi_exp',
    materials: [{ itemId: 62097, count: 3 }],
    linhThachCost: 100,
    baseQiGain: 500,
    description: 'Tăng trực tiếp Tu Vi theo phẩm chất đan dược ([1, 2, 4, 6, 10]x).',
  },
];

export const COMPOUND_ADD_DRUG_EXP: Record<CraftQuality, number> = {
  white: 10,
  green: 25,
  blue: 60,
  purple: 150,
  orange: 400,
};

export const TUI_KHI_DAN_QUALITY_MULT: Record<QualityTier, number> = {
  white: 1,
  green: 2,
  blue: 4,
  purple: 6,
  orange: 10,
  red: 15,
};

export const ALCHEMY_RANKS: Array<{ level: number; expReq: number; rateUp: number }> = [
  { level: 1, expReq: 50, rateUp: 0 },
  { level: 2, expReq: 150, rateUp: 5 },
  { level: 3, expReq: 400, rateUp: 10 },
  { level: 4, expReq: 1000, rateUp: 15 },
  { level: 5, expReq: 2200, rateUp: 22 },
  { level: 6, expReq: 4800, rateUp: 30 },
  { level: 7, expReq: 9600, rateUp: 38 },
  { level: 8, expReq: 18000, rateUp: 45 },
  { level: 9, expReq: 35000, rateUp: 55 },
  { level: 10, expReq: 999999, rateUp: 65 },
];

export const FORGE_CONSTANTS = {
  failExpMultiplier: 0.33333,
  inspiredChancePct: 10,
  inspiredExpMultiplier: 2,
  materialReturnChancePct: 10,
  baseQualityWeights: {
    white: 10,
    green: 55,
    blue: 30,
    purple: 5,
    orange: 0,
  } as Record<CraftQuality, number>,
  qualityExpFactor: {
    white: 10,
    green: 25,
    blue: 65,
    purple: 160,
    orange: 420,
  } as Record<CraftQuality, number>,
  qualityStatMult: {
    white: 1.0,
    green: 1.25,
    blue: 1.6,
    purple: 2.1,
    orange: 2.8,
    red: 3.5,
  } as Record<QualityTier, number>,
};

export const FORGE_RANKS: Array<{ level: number; expReq: number; rateUp: number }> = [
  { level: 1, expReq: 60, rateUp: 0 },
  { level: 2, expReq: 180, rateUp: 5 },
  { level: 3, expReq: 500, rateUp: 10 },
  { level: 4, expReq: 1200, rateUp: 16 },
  { level: 5, expReq: 2600, rateUp: 24 },
  { level: 6, expReq: 5500, rateUp: 32 },
  { level: 7, expReq: 11000, rateUp: 40 },
  { level: 8, expReq: 22000, rateUp: 48 },
  { level: 9, expReq: 42000, rateUp: 56 },
  { level: 10, expReq: 999999, rateUp: 68 },
];

function scaledEquipStats(tierLv: number, slotType: EquipSlotType, pathReq: CultivationPath | 'both'): StatModifiers {
  const sba = STD_BASE_LEVEL_ATTRIBS[tierLv] ?? STD_BASE_LEVEL_ATTRIBS[1];
  const slc = STD_LEVEL_CALC[tierLv] ?? STD_LEVEL_CALC[1];
  if (slotType === 'weapon') {
    const atk = Math.max(8, Math.round(sba.atk * 0.38));
    if (pathReq === 'ti') return { hp_attack: atk, crit_chance: Math.round(sba.crit * 0.25) };
    if (pathReq === 'fa') return { mp_attack: atk, crit_chance: Math.round(sba.crit * 0.25) };
    return { hp_attack: Math.round(atk * 0.7), mp_attack: Math.round(atk * 0.7), crit_chance: Math.round(sba.crit * 0.2) };
  }
  if (slotType === 'armor') {
    const def = Math.max(2, Math.round(sba.def * 0.45));
    const hp = Math.max(30, Math.round(slc.hp * 0.16));
    if (pathReq === 'ti') return { hp_defense: def, hp_max: hp };
    if (pathReq === 'fa') return { mp_defense: def, mp_max: Math.round(slc.mp * 0.22), hp_max: Math.round(hp * 0.6) };
    return { hp_defense: def, mp_defense: def, hp_max: hp };
  }
  if (slotType === 'accessory') {
    return {
      hp_hitrate: Math.max(6, Math.round(sba.hit * 0.4)),
      mp_hitrate: Math.max(6, Math.round(sba.hit * 0.4)),
      hp_dodge: Math.max(6, Math.round(sba.hit * 0.35)),
      mp_dodge: Math.max(6, Math.round(sba.hit * 0.35)),
      crit_resistance: Math.max(10, Math.round(sba.crit * 0.25)),
    };
  }
  // fabao
  return {
    hp_attack: Math.max(6, Math.round(sba.atk * 0.22)),
    mp_attack: Math.max(6, Math.round(sba.atk * 0.22)),
    hp_max: Math.max(20, Math.round(slc.hp * 0.1)),
    mp_max: Math.max(10, Math.round(slc.mp * 0.12)),
  };
}

export const FORGE_RECIPES: ForgeRecipeDef[] = [
  {
    recipeId: 1,
    equipId: 30601,
    name: 'Kiếm Ấn Thú',
    slotType: 'weapon',
    rank: 1,
    tierLevel: 2,
    pathReq: 'ti',
    materials: [
      { itemId: 62092, count: 5 },
      { itemId: 62093, count: 5 },
    ],
    linhThachCost: 20,
    baseStats: scaledEquipStats(2, 'weapon', 'ti'),
    description: 'Chiến kiếm Nhất Giai dành cho Thể Tu.',
  },
  {
    recipeId: 2,
    equipId: 30701,
    name: 'Quạt Ấn Thú',
    slotType: 'weapon',
    rank: 1,
    tierLevel: 2,
    pathReq: 'fa',
    materials: [
      { itemId: 62092, count: 5 },
      { itemId: 62093, count: 5 },
    ],
    linhThachCost: 20,
    baseStats: scaledEquipStats(2, 'weapon', 'fa'),
    description: 'Linh phiến Nhất Giai dành cho Pháp Tu.',
  },
  {
    recipeId: 3,
    equipId: 30801,
    name: 'Giáp Gấu',
    slotType: 'armor',
    rank: 1,
    tierLevel: 3,
    pathReq: 'ti',
    materials: [{ itemId: 62094, count: 5 }],
    linhThachCost: 5,
    baseStats: scaledEquipStats(3, 'armor', 'ti'),
    description: 'Hộ giáp dày dặn chế từ da gấu hoang dã.',
  },
  {
    recipeId: 4,
    equipId: 30901,
    name: 'Áo Choàng Gấu',
    slotType: 'armor',
    rank: 1,
    tierLevel: 3,
    pathReq: 'fa',
    materials: [{ itemId: 62094, count: 5 }],
    linhThachCost: 5,
    baseStats: scaledEquipStats(3, 'armor', 'fa'),
    description: 'Pháp bào nhẹ nhàng tăng Chân Nguyên hộ thể.',
  },
  {
    recipeId: 5,
    equipId: 31001,
    name: 'Vòng Tay Linh Thú',
    slotType: 'accessory',
    rank: 1,
    tierLevel: 4,
    pathReq: 'both',
    materials: [
      { itemId: 62092, count: 4 },
      { itemId: 62094, count: 4 },
    ],
    linhThachCost: 30,
    baseStats: scaledEquipStats(4, 'accessory', 'both'),
    description: 'Sức phẩm tăng độ chính xác và né tránh.',
  },
  {
    recipeId: 6,
    equipId: 30602,
    name: 'Kiếm Sấm Sét',
    slotType: 'weapon',
    rank: 2,
    tierLevel: 8,
    pathReq: 'ti',
    materials: [{ itemId: 62096, count: 10 }],
    linhThachCost: 500,
    baseStats: scaledEquipStats(8, 'weapon', 'ti'),
    description: 'Trường kiếm Nhị Giai ngưng tụ lôi quang.',
  },
  {
    recipeId: 7,
    equipId: 30702,
    name: 'Quạt Lục Bảo',
    slotType: 'weapon',
    rank: 2,
    tierLevel: 8,
    pathReq: 'fa',
    materials: [{ itemId: 62096, count: 10 }],
    linhThachCost: 500,
    baseStats: scaledEquipStats(8, 'weapon', 'fa'),
    description: 'Bảo phiến Nhị Giai khuếch đại linh lực.',
  },
  {
    recipeId: 8,
    equipId: 30802,
    name: 'Giáp Sấm Sét',
    slotType: 'armor',
    rank: 2,
    tierLevel: 8,
    pathReq: 'ti',
    materials: [{ itemId: 62096, count: 10 }],
    linhThachCost: 500,
    baseStats: scaledEquipStats(8, 'armor', 'ti'),
    description: 'Chiến giáp lôi văn hộ thể.',
  },
  {
    recipeId: 9,
    equipId: 30902,
    name: 'Thanh Huyền Tiên Y',
    slotType: 'armor',
    rank: 2,
    tierLevel: 8,
    pathReq: 'fa',
    materials: [{ itemId: 62096, count: 10 }],
    linhThachCost: 500,
    baseStats: scaledEquipStats(8, 'armor', 'fa'),
    description: 'Tiên y thanh khiết tụ hội linh khí.',
  },
  {
    recipeId: 10,
    equipId: 31002,
    name: 'Vòng Tay Sấm Sét',
    slotType: 'accessory',
    rank: 2,
    tierLevel: 9,
    pathReq: 'ti',
    materials: [{ itemId: 62096, count: 10 }],
    linhThachCost: 500,
    baseStats: scaledEquipStats(9, 'accessory', 'ti'),
    description: 'Thủ trạc gia tăng Đánh Trúng và Tránh Né.',
  },
  {
    recipeId: 11,
    equipId: 31003,
    name: 'Mặt Dây Chuyền Lục Bảo',
    slotType: 'accessory',
    rank: 2,
    tierLevel: 9,
    pathReq: 'fa',
    materials: [{ itemId: 62096, count: 10 }],
    linhThachCost: 500,
    baseStats: scaledEquipStats(9, 'accessory', 'fa'),
    description: 'Ngọc bội hộ tâm gia tăng Hội Kháng.',
  },
  {
    recipeId: 12,
    equipId: 31122,
    name: 'Ấn Sấm Sét',
    slotType: 'fabao',
    rank: 2,
    tierLevel: 10,
    pathReq: 'both',
    materials: [
      { itemId: 62096, count: 10 },
      { itemId: 62098, count: 3 },
    ],
    linhThachCost: 800,
    baseStats: scaledEquipStats(10, 'fabao', 'both'),
    description: 'Pháp Bảo mang uy năng Thiên Lôi.',
  },
  {
    recipeId: 13,
    equipId: 31123,
    name: 'Chuông Phong Lôi',
    slotType: 'fabao',
    rank: 2,
    tierLevel: 11,
    pathReq: 'both',
    materials: [
      { itemId: 62096, count: 10 },
      { itemId: 62098, count: 4 },
    ],
    linhThachCost: 1000,
    baseStats: scaledEquipStats(11, 'fabao', 'both'),
    description: 'Linh chung vang vọng âm ba phong lôi.',
  },
  {
    recipeId: 14,
    equipId: 31124,
    name: 'Tháp Phong Lôi',
    slotType: 'fabao',
    rank: 3,
    tierLevel: 13,
    pathReq: 'both',
    materials: [
      { itemId: 62098, count: 10 },
      { itemId: 62188, count: 2 },
    ],
    linhThachCost: 3500,
    baseStats: scaledEquipStats(13, 'fabao', 'both'),
    description: 'Bảo tháp trấn áp tà ma, tăng công thủ toàn diện.',
  },
  {
    recipeId: 15,
    equipId: 30603,
    name: 'Chiến Đao Huyền Thiết',
    slotType: 'weapon',
    rank: 3,
    tierLevel: 13,
    pathReq: 'ti',
    materials: [{ itemId: 62098, count: 12 }],
    linhThachCost: 3000,
    baseStats: scaledEquipStats(13, 'weapon', 'ti'),
    description: 'Trọng đao Tam Giai chém sắt như bùn.',
  },
  {
    recipeId: 16,
    equipId: 30703,
    name: 'Phất Trần Huyền Ngọc',
    slotType: 'weapon',
    rank: 3,
    tierLevel: 13,
    pathReq: 'fa',
    materials: [{ itemId: 62098, count: 12 }],
    linhThachCost: 3000,
    baseStats: scaledEquipStats(13, 'weapon', 'fa'),
    description: 'Pháp khí Tam Giai dẫn động linh khí thiên địa.',
  },
  {
    recipeId: 17,
    equipId: 30803,
    name: 'Chiến Giáp Hắc Thiết',
    slotType: 'armor',
    rank: 3,
    tierLevel: 14,
    pathReq: 'ti',
    materials: [{ itemId: 62098, count: 12 }],
    linhThachCost: 3200,
    baseStats: scaledEquipStats(14, 'armor', 'ti'),
    description: 'Giáp trụ Tam Giai phòng ngự kiên cố.',
  },
  {
    recipeId: 18,
    equipId: 30903,
    name: 'Pháp Bào Tụ Linh',
    slotType: 'armor',
    rank: 3,
    tierLevel: 14,
    pathReq: 'fa',
    materials: [{ itemId: 62098, count: 12 }],
    linhThachCost: 3200,
    baseStats: scaledEquipStats(14, 'armor', 'fa'),
    description: 'Pháp bào Tam Giai nâng cao Chân Nguyên.',
  },
  {
    recipeId: 19,
    equipId: 31129,
    name: 'Hồ Lô Lục Bảo',
    slotType: 'fabao',
    rank: 3,
    tierLevel: 15,
    pathReq: 'both',
    materials: [
      { itemId: 62098, count: 10 },
      { itemId: 62188, count: 3 },
    ],
    linhThachCost: 4500,
    baseStats: scaledEquipStats(15, 'fabao', 'both'),
    description: 'Pháp Bảo Tam Giai thu nạp linh khí hộ chủ.',
  },
  {
    recipeId: 20,
    equipId: 31004,
    name: 'Nhẫn Huyền Tinh',
    slotType: 'accessory',
    rank: 4,
    tierLevel: 17,
    pathReq: 'both',
    materials: [
      { itemId: 62224, count: 6 },
      { itemId: 62188, count: 4 },
    ],
    linhThachCost: 12000,
    baseStats: scaledEquipStats(17, 'accessory', 'both'),
    description: 'Bảo giới Tứ Giai tăng mạnh thân pháp và bạo kích.',
  },
  {
    recipeId: 21,
    equipId: 30604,
    name: 'Thần Kiếm Nguyên Anh',
    slotType: 'weapon',
    rank: 5,
    tierLevel: 20,
    pathReq: 'both',
    materials: [{ itemId: 62224, count: 12 }],
    linhThachCost: 35000,
    baseStats: scaledEquipStats(20, 'weapon', 'both'),
    description: 'Linh kiếm Ngũ Giai uy chấn Phàm Giới.',
  },
  {
    recipeId: 22,
    equipId: 30804,
    name: 'Tiên Giáp Hóa Thần',
    slotType: 'armor',
    rank: 6,
    tierLevel: 23,
    pathReq: 'both',
    materials: [{ itemId: 62224, count: 24 }],
    linhThachCost: 90000,
    baseStats: scaledEquipStats(23, 'armor', 'both'),
    description: 'Chiến giáp Lục Giai kháng thiên kiếp.',
  },
  {
    recipeId: 23,
    equipId: 31130,
    name: 'Hỗn Nguyên Đỉnh',
    slotType: 'fabao',
    rank: 8,
    tierLevel: 28,
    pathReq: 'both',
    materials: [{ itemId: 62224, count: 45 }],
    linhThachCost: 320000,
    baseStats: scaledEquipStats(28, 'fabao', 'both'),
    description: 'Cổ đỉnh Bát Giai trấn áp bát hoang.',
  },
  {
    recipeId: 24,
    equipId: 30605,
    name: 'Phi Thăng Thần Binh',
    slotType: 'weapon',
    rank: 10,
    tierLevel: 33,
    pathReq: 'both',
    materials: [{ itemId: 62224, count: 80 }],
    linhThachCost: 950000,
    baseStats: scaledEquipStats(33, 'weapon', 'both'),
    description: 'Thần binh Thập Giai chuẩn bị Phi Thăng Linh Giới.',
  },
];

export const TEMPLE_STAGES: TempleStageDef[] = [
  {
    id: 10001,
    name: 'Dã Lang Cốc',
    reqLevel: 1,
    recPower: 450,
    bossLevel: 3,
    mobName: 'Dã Lang',
    bossName: 'Hung Lang',
    drops: [62092, 62093, 62094, 62097, 64901],
    linhThachPerKill: 25,
    expBonusPerKill: 5,
  },
  {
    id: 10002,
    name: 'Loạn Tinh Nguyên',
    reqLevel: 4,
    recPower: 2000,
    bossLevel: 5,
    mobName: 'Báo Đốm',
    bossName: 'Hắc Hùng',
    drops: [62094, 62097, 64901],
    linhThachPerKill: 55,
    expBonusPerKill: 18,
  },
  {
    id: 10003,
    name: 'Tử Hà Giản',
    reqLevel: 7,
    recPower: 4000,
    bossLevel: 8,
    mobName: 'Thiết Bối Lang',
    bossName: 'Độc Giác Tê',
    drops: [62096, 62097, 62098],
    linhThachPerKill: 120,
    expBonusPerKill: 45,
  },
  {
    id: 10004,
    name: 'Vân Mộng Trạch',
    reqLevel: 10,
    recPower: 15000,
    bossLevel: 11,
    mobName: 'Thủy Xà',
    bossName: 'Huyền Quy',
    drops: [62096, 62097, 62098, 64901],
    linhThachPerKill: 260,
    expBonusPerKill: 110,
  },
  {
    id: 10005,
    name: 'Hồ Minh Sơn',
    reqLevel: 12,
    recPower: 50000,
    bossLevel: 12,
    mobName: 'Yêu Hồ',
    bossName: 'Bạch Hồ',
    drops: [62106, 62096, 62098, 68504],
    linhThachPerKill: 550,
    expBonusPerKill: 320,
  },
  {
    id: 10008,
    name: 'Hắc Thủy Hồ',
    reqLevel: 13,
    recPower: 80000,
    bossLevel: 13,
    mobName: 'Băng Xà',
    bossName: 'Hàn Tằm',
    drops: [62106, 64902, 62098],
    linhThachPerKill: 950,
    expBonusPerKill: 600,
  },
  {
    id: 10010,
    name: 'Huyễn Vụ Lâm',
    reqLevel: 14,
    recPower: 140000,
    bossLevel: 14,
    mobName: 'Độc Chu',
    bossName: 'Bọ Cạp',
    drops: [62106, 62118, 64902],
    linhThachPerKill: 1600,
    expBonusPerKill: 1200,
  },
  {
    id: 10011,
    name: 'Ẩn Ma Uyên',
    reqLevel: 15,
    recPower: 500000,
    bossLevel: 15,
    mobName: 'Âm Hồn',
    bossName: 'Quỷ Oán',
    drops: [62118, 62188, 64903, 68507],
    linhThachPerKill: 3200,
    expBonusPerKill: 2600,
  },
  {
    id: 10112,
    name: 'Cổ Kiếm Trủng',
    reqLevel: 16,
    recPower: 1200000,
    bossLevel: 16,
    mobName: 'Kiếm Linh',
    bossName: 'Cổ Kiếm Tướng',
    drops: [62118, 62188, 62224],
    linhThachPerKill: 6000,
    expBonusPerKill: 5500,
  },
  {
    id: 10113,
    name: 'Viên Đề Cốc',
    reqLevel: 17,
    recPower: 2500000,
    bossLevel: 17,
    mobName: 'Ma Viên',
    bossName: 'Cuồng Bạo Viên Vương',
    drops: [62118, 62224, 68504],
    linhThachPerKill: 11000,
    expBonusPerKill: 11000,
  },
  {
    id: 10114,
    name: 'Phục Ma Sơn',
    reqLevel: 18,
    recPower: 5500000,
    bossLevel: 18,
    mobName: 'Ma Binh',
    bossName: 'Phục Ma Tướng Quân',
    drops: [62127, 62224, 64903],
    linhThachPerKill: 22000,
    expBonusPerKill: 24000,
  },
  {
    id: 10215,
    name: 'Âm Minh Nhai',
    reqLevel: 19,
    recPower: 12000000,
    bossLevel: 19,
    mobName: 'Minh Quỷ',
    bossName: 'Âm Minh Sứ Giả',
    drops: [62127, 62188, 62224],
    linhThachPerKill: 42000,
    expBonusPerKill: 48000,
  },
  {
    id: 10216,
    name: 'Cự Tích Đảo',
    reqLevel: 20,
    recPower: 25000000,
    bossLevel: 20,
    mobName: 'Hải Tích',
    bossName: 'Cự Tích Vương',
    drops: [62127, 62224, 68507],
    linhThachPerKill: 75000,
    expBonusPerKill: 95000,
  },
  {
    id: 10217,
    name: 'Vân Hải Bình',
    reqLevel: 21,
    recPower: 45000000,
    bossLevel: 21,
    mobName: 'Vân Thú',
    bossName: 'Thanh Loan Yêu',
    drops: [62127, 62224],
    linhThachPerKill: 130000,
    expBonusPerKill: 180000,
  },
  {
    id: 10218,
    name: 'Linh Miểu Viên',
    reqLevel: 22,
    recPower: 85000000,
    bossLevel: 22,
    mobName: 'Mộc Linh',
    bossName: 'Thụ Yêu Vương',
    drops: [62127, 62224, 64903],
    linhThachPerKill: 220000,
    expBonusPerKill: 350000,
  },
  {
    id: 10219,
    name: 'Đăng Tiên Đài',
    reqLevel: 23,
    recPower: 150000000,
    bossLevel: 24,
    mobName: 'Thiên Vệ',
    bossName: 'Hộ Đài Thần Tướng',
    drops: [62127, 62224, 65010],
    linhThachPerKill: 450000,
    expBonusPerKill: 750000,
  },
];

const TOWER_BOSS_NAMES = [
  'Hoả Lang',
  'Hung Lang',
  'Hung Lang Vương',
  'Suy Mị',
  'Thiết Phiến Công Chúa',
  'Thân Công Báo',
];

export function getTowerFloorConfig(floorInput: number): TowerFloorConfig {
  const floor = Math.max(1, Math.min(1500, Math.floor(floorInput)));
  const level = Math.min(35, 1 + Math.floor(floor / 12));
  const slc = STD_LEVEL_CALC[level] ?? STD_LEVEL_CALC[1];
  const sba = STD_BASE_LEVEL_ATTRIBS[level] ?? STD_BASE_LEVEL_ATTRIBS[1];

  // Anchored to tower_monster.lua (attack = 1.5 + 0.04*(floor-2), hp = 1.04 + 0.04*(floor-2))
  // and std_standard_monster_calc[level] scaled smoothly within each 12-floor bracket.
  const bracketScale = 1 + 0.08 * ((floor - 1) % 12);
  const earlyFactor = floor <= 4 ? 0.5 + 0.1 * floor : 1;
  const hp = Math.max(60, Math.round(slc.hp * 0.65 * bracketScale * earlyFactor));
  const atk = Math.max(8, Math.round(sba.atk * 0.72 * bracketScale * earlyFactor));
  const def = Math.max(1, Math.round(sba.def * 0.68 * bracketScale * earlyFactor));

  return {
    floor,
    level,
    bossName: TOWER_BOSS_NAMES[(floor - 1) % TOWER_BOSS_NAMES.length],
    hp,
    atk,
    def,
    hit: sba.hit,
    dodge: sba.hit,
    crit: sba.crit,
    critRes: sba.crit,
    rewardLinhThach: 100 * floor,
    rewardCoDuyen: floor % 10 === 0 ? 50 : 10,
    rewardCongPhapDiem: 25 + floor * 2,
  };
}

export const SECT_LEVELS: SectLevelDef[] = [
  { level: 1, name: 'Thanh Vân Môn (Sơ Lập)', expRequired: 100, qiBonusPct: 2, attackBonusPct: 2 },
  { level: 2, name: 'Thanh Vân Môn (Nhị Phẩm)', expRequired: 300, qiBonusPct: 4, attackBonusPct: 4 },
  { level: 3, name: 'Thanh Vân Môn (Tam Phẩm)', expRequired: 700, qiBonusPct: 6, attackBonusPct: 6 },
  { level: 4, name: 'Thanh Vân Môn (Tứ Phẩm)', expRequired: 1400, qiBonusPct: 9, attackBonusPct: 9 },
  { level: 5, name: 'Thanh Vân Môn (Ngũ Phẩm)', expRequired: 2500, qiBonusPct: 12, attackBonusPct: 12 },
  { level: 6, name: 'Thanh Vân Môn (Lục Phẩm)', expRequired: 4200, qiBonusPct: 16, attackBonusPct: 15 },
  { level: 7, name: 'Thanh Vân Môn (Thất Phẩm)', expRequired: 7000, qiBonusPct: 20, attackBonusPct: 18 },
  { level: 8, name: 'Thanh Vân Môn (Bát Phẩm)', expRequired: 11000, qiBonusPct: 25, attackBonusPct: 22 },
  { level: 9, name: 'Thanh Vân Môn (Cửu Phẩm)', expRequired: 16500, qiBonusPct: 30, attackBonusPct: 26 },
  { level: 10, name: 'Thanh Vân Tiên Tông (Đỉnh Phong)', expRequired: 999999, qiBonusPct: 40, attackBonusPct: 32 },
];

export const SECT_SHOP_ITEMS: SectShopItemDef[] = [
  {
    id: 1,
    itemId: 64901,
    name: 'Hạt Thanh Linh Thảo',
    quality: 'white',
    quantity: 3,
    costContribution: 20,
    costSuVuLenh: 0,
    reqSectLevel: 1,
    description: 'Hạt giống linh thảo trồng tại Vườn Thuốc.',
  },
  {
    id: 2,
    itemId: 62400,
    name: 'Yếu Quyết Công Pháp',
    quality: 'blue',
    quantity: 1,
    costContribution: 60,
    costSuVuLenh: 1,
    reqSectLevel: 1,
    description: 'Yếu quyết dùng lĩnh ngộ Công Pháp mới.',
  },
  {
    id: 3,
    itemId: 68504,
    name: 'Hồn Thú Thạch',
    quality: 'blue',
    quantity: 3,
    costContribution: 80,
    costSuVuLenh: 1,
    reqSectLevel: 2,
    description: 'Tinh thạch bồi dưỡng Linh Thú.',
  },
  {
    id: 4,
    itemId: 64902,
    name: 'Hạt Huyễn Lung Thảo',
    quality: 'green',
    quantity: 3,
    costContribution: 100,
    costSuVuLenh: 1,
    reqSectLevel: 2,
    description: 'Hạt giống Huyễn Lung Thảo luyện đan Tam Giai.',
  },
  {
    id: 5,
    itemId: 68507,
    name: 'Trứng Linh Thú',
    quality: 'purple',
    quantity: 1,
    costContribution: 250,
    costSuVuLenh: 3,
    reqSectLevel: 3,
    description: 'Ấp nở thêm một Linh Thú mới.',
  },
];

export const INITIAL_MARKET_DEALS: MarketDeal[] = [
  {
    id: 'deal_1',
    itemId: 62097,
    name: 'Thanh Linh Thảo',
    quality: 'white',
    quantity: 5,
    currency: 'linh_thach',
    price: 80,
    purchased: false,
    discountPct: 20,
  },
  {
    id: 'deal_2',
    itemId: 64901,
    name: 'Hạt Thanh Linh Thảo',
    quality: 'white',
    quantity: 3,
    currency: 'linh_thach',
    price: 60,
    purchased: false,
  },
  {
    id: 'deal_3',
    itemId: 62096,
    name: 'Tử Hà Thiết',
    quality: 'green',
    quantity: 5,
    currency: 'linh_thach',
    price: 220,
    purchased: false,
    discountPct: 15,
  },
  {
    id: 'deal_4',
    itemId: 68504,
    name: 'Hồn Thú Thạch',
    quality: 'blue',
    quantity: 2,
    currency: 'co_duyen',
    price: 25,
    purchased: false,
  },
  {
    id: 'deal_5',
    itemId: 62400,
    name: 'Yếu Quyết Công Pháp',
    quality: 'blue',
    quantity: 1,
    currency: 'co_duyen',
    price: 40,
    purchased: false,
  },
  {
    id: 'deal_6',
    itemId: 62224,
    name: 'Huyền Tinh Thạch',
    quality: 'orange',
    quantity: 2,
    currency: 'thien_co_thach',
    price: 10,
    purchased: false,
    discountPct: 30,
  },
];

export const DAILY_QUESTS: DailyQuestDef[] = [
  {
    id: 'q_yunqi',
    title: 'Thổ Nạp tụ khí 3 lần',
    metric: 'yunqiUsed',
    target: 3,
    rewardLinhThach: 250,
    rewardCoDuyen: 20,
    rewardCongPhapDiem: 40,
  },
  {
    id: 'q_craft_pill',
    title: 'Luyện đan thành công 2 lần',
    metric: 'pillsCrafted',
    target: 2,
    rewardLinhThach: 350,
    rewardCoDuyen: 25,
    rewardCongPhapDiem: 50,
  },
  {
    id: 'q_forge',
    title: 'Luyện Khí chế tạo 1 trang bị',
    metric: 'itemsForged',
    target: 1,
    rewardLinhThach: 300,
    rewardCoDuyen: 20,
    rewardCongPhapDiem: 45,
  },
  {
    id: 'q_slay',
    title: 'Tiêu diệt 5 yêu thú tại Bí Cảnh',
    metric: 'enemiesSlain',
    target: 5,
    rewardLinhThach: 500,
    rewardCoDuyen: 35,
    rewardCongPhapDiem: 80,
  },
  {
    id: 'q_harvest',
    title: 'Thu hoạch 1 lần tại Vườn Thuốc',
    metric: 'herbsHarvested',
    target: 1,
    rewardLinhThach: 200,
    rewardCoDuyen: 15,
    rewardCongPhapDiem: 30,
  },
];

export function getItemInfo(itemId: number): { name: string; quality: QualityTier; category: ItemCategory; sellPrice: number } {
  const base = ITEMS_CATALOG[itemId];
  if (base) {
    return {
      name: base.name,
      quality: base.quality,
      category: base.category,
      sellPrice: base.sellPrice,
    };
  }
  const pill = ALCHEMY_RECIPES.find((r) => r.pillId === itemId);
  if (pill) {
    return {
      name: pill.name,
      quality: pill.quality,
      category: 'pill',
      sellPrice: Math.max(15, Math.floor(pill.linhThachCost * 0.25)),
    };
  }
  const forge = FORGE_RECIPES.find((r) => r.equipId === itemId);
  if (forge) {
    return {
      name: forge.name,
      quality: 'green',
      category: 'equip',
      sellPrice: Math.max(20, Math.floor(forge.linhThachCost * 0.3)),
    };
  }
  return {
    name: `Vật Phẩm #${itemId}`,
    quality: 'white',
    category: 'material',
    sellPrice: 10,
  };
}
