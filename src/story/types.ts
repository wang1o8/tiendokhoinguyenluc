export type StatKey = 'the' | 'ngo' | 'than' | 'tam' | 'co' | 'mi';

export const STAT_KEYS: StatKey[] = ['the', 'ngo', 'than', 'tam', 'co', 'mi'];

export const STAT_LABELS: Record<StatKey, string> = {
  the: 'Thể chất',
  ngo: 'Ngộ tính',
  than: 'Thần thức',
  tam: 'Tâm cảnh',
  co: 'Cơ duyên',
  mi: 'Mị lực',
};

export type StatBlock = Record<StatKey, number>;

export interface StoryRewards {
  linhThach?: number;
  coDuyen?: number;
  thienCoThach?: number;
  congPhapDiem?: number;
}

export interface Req {
  stat?: StatKey;
  min?: number;
  flag?: string;
  notFlag?: string;
  /** Cultivation stage (1 = Phàm Nhân, 2 = Luyện Khí ... 6 = Hóa Thần). */
  minStage?: number;
  label?: string;
}

export interface Outcome {
  text: string;
  stats?: Partial<StatBlock>;
  flags?: string[];
  clearFlags?: string[];
  rewards?: StoryRewards;
  karma?: number;
  /** Ending id: the run ends right after this outcome is acknowledged. */
  die?: string;
  /** Chain straight into another event after this outcome. */
  next?: string;
  /** Extra years skipped (e.g. closed-door seclusion). */
  years?: number;
}

export interface Choice {
  text: string;
  req?: Req[];
  check?: { stat: StatKey; dc: number };
  pass: Outcome;
  fail?: Outcome;
}

export interface StoryEvent {
  id: string;
  arc: 'main' | 'rand';
  title: string;
  text: string;
  minAge?: number;
  maxAge?: number;
  minStage?: number;
  maxStage?: number;
  needFlags?: string[];
  notFlags?: string[];
  once?: boolean;
  weight?: number;
  bg?: string;
  npc?: string;
  npcName?: string;
  choices: Choice[];
}

export interface Background {
  id: string;
  name: string;
  desc: string;
  cost: number;
  stats: Partial<StatBlock>;
  flags?: string[];
  rewards?: StoryRewards;
}

export interface Trait {
  id: string;
  name: string;
  desc: string;
  cost: number;
  stats?: Partial<StatBlock>;
  /** Flat bonus to every stat-check chance (0.05 = +5%). */
  checkBonus?: number;
  lifespanBonus?: number;
}

export interface Ending {
  id: string;
  title: string;
  text: string;
  bonus: number;
  unlockBackground?: string;
  unlockTrait?: string;
  /** Marks a portal ending that will open a parallel-world Tale later. */
  gate?: 'nghich' | 'bailuyen';
}

export interface LogEntry {
  age: number;
  text: string;
  kind: 'info' | 'good' | 'bad' | 'event';
}

export interface PendingEvent {
  eventId: string;
  result: null | { text: string; passed: boolean | null; chance: number | null; next?: string; die?: string };
}

export interface StoryRun {
  id: string;
  name: string;
  background: string;
  traits: string[];
  age: number;
  yearProgressMs: number;
  stats: StatBlock;
  flags: string[];
  done: string[];
  recent: string[];
  log: LogEntry[];
  pending: PendingEvent | null;
  speed: 1 | 3 | 10;
  paused: boolean;
  karma: number;
  lifespanBonus: number;
  checkBonus: number;
  rngState: number;
  ended: null | { endingId: string; legacyGain: number; newEnding: boolean };
}

export interface StoryMeta {
  legacy: number;
  totalRuns: number;
  endings: string[];
  backgrounds: string[];
  traits: string[];
  gates: string[];
}

export interface StoryState {
  version: 1;
  meta: StoryMeta;
  run: StoryRun | null;
}
