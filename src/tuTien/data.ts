import type {
  ArtifactDef,
  BackgroundDef,
  EndingDef,
  FactionId,
  ItemDef,
  LocationDef,
  PetDef,
  RealmStageId,
  Season,
  SectDef,
  SkillDef,
  TalentDef,
} from './types';

import raw_SEASONS from '../../public/story/catalog/seasons.json';
export const SEASONS = raw_SEASONS as unknown as Season[];
import raw_REALM_NAMES from '../../public/story/catalog/realm_names.json';
export const REALM_NAMES = raw_REALM_NAMES as unknown as Record<RealmStageId, string>;
import raw_REALM_MAX_SUB from '../../public/story/catalog/realm_max_sub.json';
export const REALM_MAX_SUB = raw_REALM_MAX_SUB as unknown as Record<RealmStageId, number>;
import raw_REALM_LIFESPAN from '../../public/story/catalog/realm_lifespan.json';
export const REALM_LIFESPAN = raw_REALM_LIFESPAN as unknown as Record<RealmStageId, number>;
import raw_REALM_TUVI_BASE from '../../public/story/catalog/realm_tuvi_base.json';
export const REALM_TUVI_BASE = raw_REALM_TUVI_BASE as unknown as Record<RealmStageId, number>;
import raw_FACTION_LABELS from '../../public/story/catalog/faction_labels.json';
export const FACTION_LABELS = raw_FACTION_LABELS as unknown as Record<FactionId, string>;
import raw_FACTION_DESC from '../../public/story/catalog/faction_desc.json';
export const FACTION_DESC = raw_FACTION_DESC as unknown as Record<FactionId, string>;
import raw_QUALITY_COLOR from '../../public/story/catalog/quality_color.json';
export const QUALITY_COLOR = raw_QUALITY_COLOR as unknown as Record<string, string>;
import raw_QUALITY_LABEL from '../../public/story/catalog/quality_label.json';
export const QUALITY_LABEL = raw_QUALITY_LABEL as unknown as Record<string, string>;
import raw_LOCATIONS from '../../public/story/catalog/locations.json';
export const LOCATIONS = raw_LOCATIONS as unknown as LocationDef[];
import raw_SECTS from '../../public/story/catalog/sects.json';
export const SECTS = raw_SECTS as unknown as SectDef[];
import raw_ITEMS from '../../public/story/catalog/items.json';
export const ITEMS = raw_ITEMS as unknown as Record<string, ItemDef>;
import raw_SKILLS from '../../public/story/catalog/skills.json';
export const SKILLS = raw_SKILLS as unknown as SkillDef[];
import raw_ARTIFACTS from '../../public/story/catalog/artifacts.json';
export const ARTIFACTS = raw_ARTIFACTS as unknown as ArtifactDef[];
import raw_PETS from '../../public/story/catalog/pets.json';
export const PETS = raw_PETS as unknown as PetDef[];
import raw_BACKGROUNDS from '../../public/story/catalog/backgrounds.json';
export const BACKGROUNDS = raw_BACKGROUNDS as unknown as BackgroundDef[];
import raw_TALENTS from '../../public/story/catalog/talents.json';
export const TALENTS = raw_TALENTS as unknown as TalentDef[];
import raw_ENDINGS from '../../public/story/catalog/endings.json';
export const ENDINGS = raw_ENDINGS as unknown as EndingDef[];
import raw_RANDOM_RUMORS from '../../public/story/catalog/random_rumors.json';
export const RANDOM_RUMORS = raw_RANDOM_RUMORS as unknown as string[];
import raw_RANDOM_NAME_PREFIX from '../../public/story/catalog/random_name_prefix.json';
export const RANDOM_NAME_PREFIX = raw_RANDOM_NAME_PREFIX as unknown as string[];
import raw_RANDOM_NAME_SUFFIX from '../../public/story/catalog/random_name_suffix.json';
export const RANDOM_NAME_SUFFIX = raw_RANDOM_NAME_SUFFIX as unknown as string[];
