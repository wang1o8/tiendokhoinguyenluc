import type { AnimState, GameEvent } from './events';

export type CultivationPath = 'ti' | 'fa';
export type Gender = 'male' | 'female';
export type QualityTier = 'white' | 'green' | 'blue' | 'purple' | 'orange' | 'red';
export type CraftQuality = 'white' | 'green' | 'blue' | 'purple' | 'orange';

export type MainTabId = 'dong_phu' | 'nhan_vat' | 'bi_canh' | 'lich_luyen' | 'tong_mon' | 'nhan_sinh';
export type DongPhuSubTab = 'ashram' | 'drug' | 'forge' | 'plant' | 'energy';
export type NhanVatSubTab = 'stats' | 'skill' | 'inner_skill' | 'baggage';
export type LichLuyenSubTab = 'tower' | 'pet' | 'gubao';
export type TongMonSubTab = 'gang' | 'quest' | 'shop';

export type EquipSlotType = 'weapon' | 'armor' | 'accessory' | 'fabao';
export type ItemCategory =
  | 'material'
  | 'herb'
  | 'seed'
  | 'pill'
  | 'equip'
  | 'pet_item'
  | 'token'
  | 'book';

export type PillEffectKind =
  | 'breakthrough'
  | 'heal'
  | 'arcanum_physique'
  | 'arcanum_psyche'
  | 'qi_exp';

export interface StatModifiers {
  hp_max?: number;
  mp_max?: number;
  hp_attack?: number;
  mp_attack?: number;
  hp_defense?: number;
  mp_defense?: number;
  hp_hitrate?: number;
  mp_hitrate?: number;
  hp_dodge?: number;
  mp_dodge?: number;
  crit_chance?: number;
  crit_resistance?: number;
  crit_damage?: number;
  crit_defense?: number;
  recovery_hp?: number;
  recovery_mp?: number;
  endurance?: number;
  pierce?: number;
  pierce_resistance?: number;
  physique?: number;
  psyche?: number;
  agility?: number;
  all_base_bonus_addition?: number;
  benyuan_skill_damage?: number;
  attack_xian_enhance?: number;
  exp_rate_pct?: number;
  hp_max_pct?: number;
  mp_max_pct?: number;
  hp_attack_pct?: number;
  mp_attack_pct?: number;
  defense_pct?: number;
  recovery_pct?: number;
}

export interface InventoryItem {
  uid: string;
  itemId: number;
  name: string;
  category: ItemCategory;
  quality: QualityTier;
  quantity: number;
  slotType?: EquipSlotType;
  pathReq?: CultivationPath | 'both';
  levelReq?: number;
  stats?: StatModifiers;
  refineLevel?: number;
}

export interface GardenPlot {
  index: number;
  unlocked: boolean;
  seedId: number | null;
  plantedAt: number | null;
  durationMs: number;
  acceleratedMs: number;
  ready: boolean;
}

export interface MarketDeal {
  id: string;
  itemId: number;
  name: string;
  quality: QualityTier;
  quantity: number;
  currency: 'linh_thach' | 'co_duyen' | 'thien_co_thach';
  price: number;
  purchased: boolean;
  discountPct?: number;
}

export interface PathCultivationState {
  level: number;
  subLayer: number;
  exp: number;
  failStreak: number;
  punishUntil: number;
  breakthroughPillsQueued: number;
  totalBreakthroughs: number;
}

export interface CultivationState {
  primaryPath: CultivationPath;
  dualPathUnlocked: boolean;
  ascended: boolean;
  ti: PathCultivationState;
  fa: PathCultivationState;
  daoNien: number;
  daoNienProgressMs: number;
  yunqiCount: number;
  lastYunqiAt: number;
  lastYunqiMult: number;
  bonusPhysique: number;
  bonusPsyche: number;
  bonusAgility: number;
}

export interface HouseState {
  energyLevel: number;
  houseEnergy: number;
  absorbPct: number;
  plots: GardenPlot[];
}

export interface CurrenciesState {
  linhThach: number;
  coDuyen: number;
  thienCoThach: number;
  suVuLenh: number;
  congPhapDiem: number;
  yeuQuyetCongPhap: number;
  sectContribution: number;
}

export interface SkillsState {
  learnedSkills: Record<number, number>;
  equippedLoadout: (number | null)[]; // 6 slots
  innerSkills: Record<number, number>;
}

export interface CraftState {
  alchemyLevel: number;
  alchemyExp: number;
  forgeLevel: number;
  forgeExp: number;
  totalPillsCrafted: number;
  totalItemsForged: number;
}

export interface EquippedGearState {
  weapon: InventoryItem | null;
  armor: InventoryItem | null;
  accessory: InventoryItem | null;
  fabao: (InventoryItem | null)[]; // up to 6 slots (unlock at Lv 1, 7, 13, 16, 19, 22)
}

export interface OwnedPetState {
  petId: number;
  level: number;
  exp: number;
  star: number;
}

export interface PetsState {
  owned: Record<number, OwnedPetState>;
  activePetId: number | null;
}

export interface RelicsState {
  owned: Record<number, number>; // gubaoId -> star level (1..5)
  equipped: (number | null)[]; // up to 3 slots (unlock at Lv 15, 18, 21)
}

export interface WorldState {
  currentStageId: number;
  unlockedStageIds: number[];
  clearedStageIds: number[];
  towerHighestFloor: number;
  towerCurrentFloor: number;
  towerSweptToday: boolean;
}

export interface SectState {
  sectLevel: number;
  sectExp: number;
  dailyDonations: number;
  boughtShopIds: number[];
}

export interface MarketState {
  deals: MarketDeal[];
  refreshCount: number;
  lastRefreshAt: number;
}

export interface QuestProgressState {
  cultivateTicks: number;
  yunqiUsed: number;
  pillsCrafted: number;
  itemsForged: number;
  enemiesSlain: number;
  herbsHarvested: number;
  claimedIds: string[];
}

export interface CombatEntityState {
  id: string;
  name: string;
  level: number;
  isBoss: boolean;
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  atkType: CultivationPath;
  atk: number;
  def: number;
  hit: number;
  dodge: number;
  crit: number;
  critRes: number;
  attackTimerMs: number;
  attackIntervalMs: number;
  dissolveType?: 'fire' | 'ice' | null;
}

export interface CombatSnapshot {
  mode: 'temple' | 'tower';
  stageId: number;
  towerFloor: number;
  inBossFight: boolean;
  autoSkill: boolean;
  enemy: CombatEntityState | null;
  playerHp: number;
  playerMaxHp: number;
  playerMp: number;
  playerMaxMp: number;
  playerShield: number;
  skillCooldowns: Record<number, number>;
  manualOpReadyAt: number;
  drugReadyAt: number;
  petAttackTimerMs: number;
  battleStatus: 'idle' | 'fighting' | 'victory' | 'defeat';
  killCount: number;
  dropsEarned: Record<number, number>;
  linhThachEarned: number;
  combatLog: string[];
}

export interface TribulationStrikeResult {
  strikeIndex: number;
  multiplier: number;
  rawDamage: number;
  shieldAbsorbed: number;
  hpDamage: number;
  remainingHp: number;
  remainingMp: number;
  survived: boolean;
}

export interface TribulationState {
  active: boolean;
  path: CultivationPath;
  fromLevel: number;
  toLevel: number;
  stage: number;
  baseDamage: number;
  currentStrike: number;
  totalStrikes: number;
  strikes: TribulationStrikeResult[];
  status: 'pending' | 'striking' | 'passed' | 'failed';
  startedAt: number;
}

export interface OfflineRewardSummary {
  dtSec: number;
  orbsCount: number;
  claimedOrbs: number;
  tiExp: number;
  faExp: number;
  linhThach: number;
  daoNienGained: number;
  templeCycles: number;
  drops: Array<{
    itemId: number;
    name: string;
    quality: QualityTier;
    quantity: number;
  }>;
}

export interface SettingsState {
  muted: boolean;
  bgmVolume: number;
  sfxVolume: number;
}

export interface GameState {
  version: 1;
  created: boolean;
  daoName: string;
  gender: Gender;
  rngSeed: number;
  cultivation: CultivationState;
  house: HouseState;
  currencies: CurrenciesState;
  skills: SkillsState;
  craft: CraftState;
  inventory: InventoryItem[];
  equipped: EquippedGearState;
  pets: PetsState;
  relics: RelicsState;
  world: WorldState;
  sect: SectState;
  market: MarketState;
  quests: QuestProgressState;
  combat: CombatSnapshot;
  tribulation: TribulationState | null;
  pendingOffline: OfflineRewardSummary | null;
  settings: SettingsState;
  createdAt: number;
  lastTickAt: number;
  virtualClockOffsetMs: number;
}

export interface CombatPowerBreakdown {
  baseCapacity: number;
  levelFixCapacity: number;
  percentCapacity: number;
  totalCapacity: number;
  bySource: {
    realm: number;
    equipment: number;
    innerSkill: number;
    pet: number;
    relic: number;
    arcanum: number;
  };
}

export interface DerivedStats {
  hp_max: number;
  mp_max: number;
  hp_attack: number;
  mp_attack: number;
  hp_defense: number;
  mp_defense: number;
  hp_hitrate: number;
  mp_hitrate: number;
  hp_dodge: number;
  mp_dodge: number;
  crit_chance: number;
  crit_resistance: number;
  crit_damage: number;
  crit_defense: number;
  recovery_hp: number;
  recovery_mp: number;
  endurance: number;
  pierce: number;
  pierce_resistance: number;
  all_base_bonus_addition: number;
  exp_rate_bonus_pct: number;
  ti_exp_per_sec: number;
  fa_exp_per_sec: number;
  combat_capacity: number;
  power_breakdown: CombatPowerBreakdown;
}

export interface GameDebugApi {
  events: GameEvent[];
  getState: () => GameState;
  getDerivedStats: () => DerivedStats;
  getEvents: () => GameEvent[];
  clearEvents: () => void;
  advanceTimeMs: (ms: number) => void;
  setSeed: (seed: number) => void;
  forceEnemyHp: (hp: number) => void;
  setRealmForTest?: (path: CultivationPath, level: number, subLayer?: number) => void;
  getLastAnim?: () => AnimState | null;
}

declare global {
  interface Window {
    __GAME_DEBUG__?: GameDebugApi;
  }
}
