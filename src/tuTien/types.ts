import raw_CULTIVATION_PATHS from '../../public/story/catalog/cultivation_paths.json';
import raw_SIX_STAT_SHORT from '../../public/story/catalog/six_stat_short.json';
import raw_SIX_STAT_LABELS from '../../public/story/catalog/six_stat_labels.json';
import raw_SIX_STAT_KEYS from '../../public/story/catalog/six_stat_keys.json';
export type SixStatKey = 'nhuc_than' | 'than_phap' | 'ngo_tinh' | 'khi_van' | 'can_co' | 'than_thuc';

export const SIX_STAT_KEYS: SixStatKey[] = raw_SIX_STAT_KEYS as unknown as  SixStatKey[];

export const SIX_STAT_LABELS: Record<SixStatKey, string> = raw_SIX_STAT_LABELS as unknown as  Record<SixStatKey, string>;

export const SIX_STAT_SHORT: Record<SixStatKey, string> = raw_SIX_STAT_SHORT as unknown as  Record<SixStatKey, string>;

export type SixStatBlock = Record<SixStatKey, number>;

export type Gender = 'male' | 'female';
export type FactionId = 'chinh' | 'ma' | 'giang_ho';
export type Season = 'Xuân' | 'Hạ' | 'Thu' | 'Đông' | 'Giao Thời';
export type BottomTabId = 'journal' | 'bag' | 'skills' | 'artifacts' | 'sect' | 'reputation' | 'world';
export type AppScreen = 'title' | 'create' | 'play' | 'ending' | 'archive' | 'reincarnation';

export type CultivationPathId =
  | 'phap_tu'
  | 'the_tu'
  | 'kiem_tu'
  | 'ma_tu'
  | 'co_tu'
  | 'quy_tu'
  | 'dan_phu_tu'
  | 'ngu_thu_tu';

export type GaugeKey =
  | 'linh_luc_loan'
  | 'huyet_sat'
  | 'kiem_tam_ton'
  | 'sat_y'
  | 'co_hunger'
  | 'am_khi'
  | 'dan_doc'
  | 'thu_hon_loan'
  | 'tam_ma';

export const CULTIVATION_PATHS: Array<{
  id: CultivationPathId;
  name: string;
  gauge: GaugeKey;
  gaugeName: string;
  desc: string;
}> = raw_CULTIVATION_PATHS as unknown as  Array<{
  id: CultivationPathId;
  name: string;
  gauge: GaugeKey;
  gaugeName: string;
  desc: string;
}>;

export interface QueuedEventEntry {
  id: string;
  turnsLeft: number;
  at?:number; source?:string; manual?:boolean; immediate?:boolean;
}

export type RealmStageId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9; // Phàm Nhân, Luyện Khí, Trúc Cơ, Kết Đan, Nguyên Anh, Hóa Thần
export type ItemKind = 'weapon' | 'armor' | 'accessory' | 'pill' | 'manual' | 'material' | 'artifact';
export type Quality = 'white' | 'green' | 'blue' | 'purple' | 'orange';

export interface ItemDef {
  id: string;
  name: string;
  kind: ItemKind;
  quality: Quality;
  desc: string;
  price: number;
  atk?: number;
  def?: number;
  hp?: number;
  spirit?: number;
  critPct?: number;
  dodgePct?: number;
  healHp?: number;
  healSpirit?: number;
  tuVi?: number;
  lifespan?: number;
  rerollToken?: number;
  skillId?: string;
  statBonus?: Partial<SixStatBlock>;
}

export interface InventoryEntry {
  uid: string;
  defId: string;
  qty: number;
}

export interface SkillDef {
  id: string;
  name: string;
  path: 'Khí Tu' | 'Thể Tu' | 'Kiếm Tu' | 'Ma Đạo';
  quality: Quality;
  desc: string;
  costSpirit: number;
  powerMult: number; // Combat dmg multiplier
  atkBonus: number;
  defBonus: number;
  tuViRatePct: number; // Bonus % tu vi per seclusion
  priceContribution: number;
  priceLinhThach: number;
}

export interface ArtifactDef {
  id: string;
  name: string;
  quality: Quality;
  desc: string;
  atk: number;
  def: number;
  hp: number;
  critPct: number;
  recipeCost: number; // Linh thach
  recipeName: string;
  reqStage: RealmStageId;
}

export interface PetDef {
  id: string;
  name: string;
  quality: Quality;
  desc: string;
  atk: number;
  def: number;
  tuViPct: number;
  price: number;
}

export interface SectDef {
  id: string;
  name: string;
  faction: FactionId;
  pathTag: string;
  desc: string;
  minRep: number;
  locationId: string;
  shopSkills: string[];
}

export interface LocationDef {
  worldId?:string;
  id: string;
  name: string;
  region: string;
  faction: FactionId | 'trung_lap';
  desc: string;
  x: number; // 0..100 percent on map
  y: number; // 0..100 percent on map
  minStage: RealmStageId;
  travelCost: number; // Linh thach per jump
  connections: string[];
}

export interface BackgroundDef {
  id: string;
  name: string;
  desc: string;
  cost: number; // Legacy points
  stats: Partial<SixStatBlock>;
  linhThach: number;
  startLocation: string;
  flags?: string[];
  startItems?: string[];
}

export interface TalentDef {
  id: string;
  name: string;
  quality: Quality;
  desc: string;
  cost: number; // Legacy points
  stats?: Partial<SixStatBlock>;
  tuViPct?: number;
  checkBonus?: number;
  lifespanBonus?: number;
  rerollStart?: number;
}

export interface EndingDef {
  id: string;
  title: string;
  subtitle: string;
  text: string;
  bonusLegacy: number;
  gate?: 'nghich' | 'bailuyen';
  unlockBackground?: string;
  unlockTalent?: string;
}

export interface EventReq {
  stat?: SixStatKey;
  min?: number;
  flag?: string;
  notFlag?: string;
  minStage?: RealmStageId;
  minRep?: { faction: FactionId; value: number };
  minLinhThach?: number;
  requirePaths?: CultivationPathId[];
  label?: string;
}

export interface EventOutcome {
  text: string;
  stats?: Partial<SixStatBlock>;
  hp?: number;
  spirit?: number;
  tuVi?: number;
  linhThach?: number;
  rerollToken?: number;
  lifespan?: number;
  rep?: Partial<Record<FactionId, number>>;
  gaugeKey?: GaugeKey;
  gaugeDelta?: number;
  flags?: string[];
  removeFlags?: string[];
  queueEvent?: { id: string; delayTurns: number };
  items?: string[];
  next?: string;
  die?: string;
  combat?: EnemyDef;
}

export interface EventChoice {
  text: string;
  subText?: string;
  req?: EventReq[];
  check?: {
    stat: SixStatKey;
    dc: number; // Target for d20 + statMod + bonus
  };
  pass: EventOutcome;
  crit?: EventOutcome; // Natural 20
  fail?: EventOutcome;
  fumble?: EventOutcome; // Natural 1
}

export interface StoryEventDef {
  packId?:string;
  contentTags?:import('./contentSettings').ContentTag[];
  world?:string;
  locations?:string[];
  exactAge?:number;
  queuedOnly?:boolean;
  backgrounds?:string[];
  talents?:string[];
  unaligned?:boolean;
  initiation?: CultivationPathId;
  id: string;
  arc: 'main' | 'explore' | 'sect' | 'market';
  eventType?: 'one_off' | 'chain' | 'threshold' | 'milestone' | 'hidden' | 'variant';
  title: string;
  locationId?: string;
  minStage?: RealmStageId;
  maxStage?: RealmStageId;
  minAge?: number;
  needFlags?: string[];
  notFlags?: string[];
  requirePaths?: CultivationPathId[];
  condition?: string;
  once?: boolean;
  weight?: number;
  npcName?: string;
  npcImg?: string;
  text: string;
  choices: EventChoice[];
}

export interface EnemyDef {
  id: string;
  name: string;
  realmLabel: string;
  hp: number;
  atk: number;
  def: number;
  dodgePct: number;
  rewardLinhThach: number;
  rewardTuVi: number;
  rewardItem?: string;
  rewardRep?: Partial<Record<FactionId, number>>;
  avatar?: string;
  onWinText?: string;
  onWinFlags?: string[];
  onLoseDie?: string;
}

export interface DiceRollState {
  stat: SixStatKey;
  dc: number;
  die: number; // 1..20
  statMod: number;
  bonus: number;
  total: number;
  isCrit: boolean;
  isFumble: boolean;
  passed: boolean;
  rolling: boolean;
  choiceIdx: number;
  rerollsUsed: number;
}

export interface CombatState {
  bout?:import('./martial').Bout;
  reply?:number;
  healed?:boolean;
  guarded?:boolean;
  techUsed?: boolean;
  ward?: number;
  venom?: number;
  enemy: EnemyDef;
  enemyHp: number;
  enemyMaxHp: number;
  turn: number;
  log: string[];
  lastRoll: null | {
    die: number;
    mod: number;
    total: number;
    dmg: number;
    label: string;
    isCrit: boolean;
    isFumble: boolean;
  };
  finished: null | 'win' | 'lose' | 'flee';
  rewardSummary?: string;
}

export interface ActiveEventState {
  continued?:boolean;
  eventId: string;
  dice: DiceRollState | null;
  outcomeText: string | null;
  outcomeTone: 'normal' | 'good' | 'crit' | 'bad' | 'fumble';
  outcomeEffects: string[];
  nextEventId?: string;
  dieEndingId?: string;
  triggerCombat?: EnemyDef;
}

export interface RumorEntry {
  id: string;
  year: number;
  text: string;
  icon: string;
}

export interface JournalEntry {
  year: number;
  season: Season;
  text: string;
  tone: 'info' | 'good' | 'bad' | 'event';
}

export interface EquippedSlots {
  weapon: string | null;
  armor: string | null;
  acc1: string | null;
  acc2: string | null;
  artifact: string | null;
}

export interface PlayerRun {
  contacts?:Record<string,number>;
  observed?:string[];
  pins?:string[];
  travelLog?:{year:number;place:string;id:string;title:string;choice:string}[];
  fieldStamp?:number;

  journey?:import('./expedition').Journey;
  incarnation?:string;
  heaven?:import('./heaven').Heaven;
  books?:Record<string,import('./orchestra').Life>;
  receipts?:string[];
  name: string;
  gender: Gender;
  mode: 'custom' | 'fate';
  backgroundId: string;
  talentIds: string[];
  stats: SixStatBlock;
  thienTuPct: number; // 20..95 cultivation talent %
  stage: RealmStageId;
  subLayer: number; // 1..3 (Sơ/Trung/Hậu Kỳ) or 1..13 for Luyện Khí
  tuVi: number;
  tuViMax: number;
  age: number;
  maxAge: number;
  year: number;
  seasonIdx: number; // 0..3
  hp: number;
  hpMax: number;
  spirit: number;
  spiritMax: number;
  linhThach: number;
  rerollTokens: number; // Thiên Mệnh phù / Cơ Duyên reroll
  locationId: string;
  visitedLocations: string[];
  river?:import("./river").River;
  stillness?:number;
  kin?: import('./kin').Kin;
  workshop?: import('./workshop').Workshop;
  atlas?: import('./world').AtlasState;
  sectId: string | null;
  contribution: number;
  rep: Record<FactionId, number>;
  equipped: EquippedSlots;
  inventory: InventoryEntry[];
  learnedSkills: string[];
  activeSkillId: string | null;
  ownedArtifacts: string[];
  ownedPets: string[];
  activePetId: string | null;
  flags: string[];
  doneEvents: string[];
  recentEvents: string[];
  pathId?: CultivationPathId;
  root?: {name:string;rate:number};
  insight?:number;
  setbacks?:Record<string,number>;
  practiceBonus?: number;
  gauges?: Partial<Record<GaugeKey, number>>;
  supply?:import("./frontier").Supply;
  arts?:import('./nghe').Arts;
  sagas?:Record<string,import("./pathSaga").Saga>;
  sagaLegacy?:string[];
  queuedEvents?: QueuedEventEntry[];
  rumors: RumorEntry[];
  journal: JournalEntry[];
  activeEvent: ActiveEventState | null;
  activeCombat: CombatState | null;
  rngState: number;
  ending: null | {
    endingId: string;
    legacyGain: number;
    isNew: boolean;
  };
}

export interface MetaProgress {
  chronicle?: import('./kin').Chronicle;
  legacy: number; // Luân Hồi Điểm
  totalRuns: number;
  bestStage: RealmStageId;
  endings: string[];
  unlockedBackgrounds: string[];
  unlockedTalents: string[];
  openedGates: string[]; // 'nghich' | 'bailuyen'
}

export interface TuTienSave {
  version: 2;
  meta: MetaProgress;
  run: PlayerRun | null;
  muted: boolean;
}
