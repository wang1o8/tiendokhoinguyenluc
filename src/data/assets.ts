import type { CultivationPath, EquipSlotType, Gender, ItemCategory } from '../types/game';

/**
 * Verified asset manifest extracted directly from the original Nhất Niệm Tiêu Dao APK
 * (`nhatniem.zip` -> `init_aab.apk` -> `asset_package.asset`, and `audio_aab.apk` -> `audio_package.asset`).
 */

export const BG_ASSETS = {
  dongfu: '/assets/bg/dongfu7.webp',
  dongfuAlt: '/assets/bg/dongfu8.webp',
  tower: '/assets/bg/tower_bg.webp',
  tribulation: '/assets/bg/bj_ztzb.webp',
  combat: '/assets/bg/bg_galaxy.webp',
  garden: '/assets/bg/dress_bg_2.webp',
  sect: '/assets/bg/bj_2.webp',
  createDao: '/assets/bg/bg_galaxy.webp',
  bossBanner: '/assets/bg/top_role.webp',
  alchemyBanner: '/assets/bg/sc_yaotong.webp',
} as const;

export const VFX_ASSETS = {
  cloud: '/assets/vfx/ef_yun_10.webp',
  cloudAlt: '/assets/vfx/ef_yun_11.webp',
  glow: '/assets/vfx/dr_glow_01.webp',
  glowGold: '/assets/vfx/dr_glow_02.webp',
  slash: '/assets/vfx/daoguang_001_x.webp',
  slashAlt: '/assets/vfx/daoguang_006_sll.webp',
  fire: '/assets/vfx/ef_fire01_LK.webp',
  fireAlt: '/assets/vfx/ef_fire05_LK.webp',
  ring: '/assets/vfx/ef_quan6.webp',
  ringAlt: '/assets/vfx/ef_quan8.webp',
  crater: '/assets/vfx/ef_dilie01_LK.webp',
  aura: '/assets/vfx/aura_slam.webp',
  beam: '/assets/vfx/ef_tower_guang01.webp',
} as const;

const PLAYER_MALE_AVATARS = [
  '/assets/player/combat_1001.webp',
  '/assets/player/combat_1002.webp',
  '/assets/player/combat_1003.webp',
  '/assets/player/combat_1004.webp',
  '/assets/player/combat_1005.webp',
  '/assets/player/combat_1006.webp',
  '/assets/player/combat_1007.webp',
  '/assets/player/combat_1008.webp',
];

const PLAYER_FEMALE_AVATARS = [
  '/assets/player/combat_2001.webp',
  '/assets/player/combat_2002.webp',
  '/assets/player/combat_2003.webp',
  '/assets/player/combat_2004.webp',
  '/assets/player/combat_2005.webp',
  '/assets/player/combat_2006.webp',
  '/assets/player/combat_2007.webp',
  '/assets/player/combat_2008.webp',
];

const HERB_ICONS = [
  '63001', '63002', '63003', '63004', '63005', '63101', '63102', '63103', '63104', '63105',
  '63111', '63112', '63113', '63114', '63115', '63121', '63122', '63123', '63124', '63125',
];

const ORE_ICONS = [
  '62001', '62002', '62003', '62004', '62005', '62006', '62007', '62008', '62009', '62010',
  '62011', '62012', '62013', '62014', '62015', '62016', '62017', '62018', '62019', '62020',
];

const PILL_ICONS = [
  '65002', '65006', '65007', '65008', '65009', '65010', '65011', '65012', '65013', '65014',
  '65015', '65016', '65017', '65018', '65019', '65020', '65021', '65022', '65023', '65024',
];

const ROBE_ICONS = [
  '31249', '31250', '31251', '31252', '31253', '31254', '31255', '31256', '31257', '31258',
  '31259', '31260', '31261', '31262', '31263', '31264', '31265', '31266', '31267', '31268',
];

const SEED_ICONS = [
  '68001', '68002', '68003', '68004', '68005', '68006', '68007', '68008', '68009', '68010',
];

const CAULDRON_ICONS = [
  '64001', '64101', '64102', '64121', '64141', '64143',
];

const PLOT_ICONS = [
  '400001', '400002', '400003', '400004', '400005', '400006',
];

const GUBAO_ICONS = [
  '91002', '91003', '91004', '91028', '91037', '91039', '91046', '91047', '91070',
  'n91030', 'n91039', 'n91048', 'n91054', 'n91084', 'n91113',
];

const SKILL_ICONS = [
  '10001', '10002', '10003', '10004', '1004', '10101', '10103', '10201', '10203', '10204',
  '10205', '10206', '10207', '10208', '10209', '10210', '10211', '10212', '10213', '10214',
];

const PET_SPRITES = [
  '7006', '7008', '7009', '7012', '7014', '7015', '7016', '7025', '7027', '7037',
  '7038', '7039', '205', '206', '208', '209', '210', '106',
];

const NPC_SPRITES = [
  '101', '102', '103', '104', '105', '106', '107', '108', '109', '112',
  '113', '182', '183', '188', '197', '209', '8061', '2001001', '2001002', '2001003',
  '2002001', '2002002', '2007001', '2007002',
];

const EXACT_ITEM_ICONS = new Set(['65010', '65014', '68507']);

function pick<T>(arr: readonly T[], seed: number): T {
  const idx = Math.abs(Math.floor(seed)) % arr.length;
  return arr[idx];
}

export function getPlayerPortrait(gender: Gender, path: CultivationPath, level = 1): string {
  const list = gender === 'female' ? PLAYER_FEMALE_AVATARS : PLAYER_MALE_AVATARS;
  const tierOffset = Math.min(3, Math.floor(Math.max(0, level - 1) / 8));
  const pathOffset = path === 'fa' ? 4 : 0;
  return list[(pathOffset + tierOffset) % list.length];
}

export function getItemIconPath(
  itemId: number,
  category?: ItemCategory | string,
  slotType?: EquipSlotType | string,
): string {
  const idStr = String(itemId);
  if (EXACT_ITEM_ICONS.has(idStr)) {
    return `/assets/icons/items/${idStr}.webp`;
  }
  if (slotType || category === 'equipment') {
    if (slotType === 'weapon' || slotType === 'treasure' || slotType === 'accessory') {
      return `/assets/icons/gubao/${pick(GUBAO_ICONS, itemId)}.webp`;
    }
    return `/assets/icons/items/${pick(ROBE_ICONS, itemId)}.webp`;
  }
  if (category === 'pill') return `/assets/icons/items/${pick(PILL_ICONS, itemId)}.webp`;
  if (category === 'herb') return `/assets/icons/items/${pick(HERB_ICONS, itemId)}.webp`;
  if (category === 'seed') return `/assets/icons/items/${pick(SEED_ICONS, itemId)}.webp`;
  if (category === 'ore' || category === 'material') return `/assets/icons/items/${pick(ORE_ICONS, itemId)}.webp`;
  if (category === 'relic') return `/assets/icons/gubao/${pick(GUBAO_ICONS, itemId)}.webp`;
  if (category === 'scroll' || category === 'skill') return `/assets/icons/skills/${pick(SKILL_ICONS, itemId)}.webp`;
  return `/assets/icons/items/${pick(PILL_ICONS, itemId)}.webp`;
}

export function getCauldronIconPath(level = 0): string {
  return `/assets/icons/items/${pick(CAULDRON_ICONS, level)}.webp`;
}

export function getForgeIconPath(): string {
  return '/assets/icons/gubao/91037.webp';
}

export function getPlotIconPath(seed = 0): string {
  return `/assets/icons/items/${pick(PLOT_ICONS, seed)}.webp`;
}

export function getPetSpritePath(petId: number): string {
  return `/assets/pets/${pick(PET_SPRITES, petId)}.webp`;
}

export function getRelicIconPath(relicId: number): string {
  return `/assets/icons/gubao/${pick(GUBAO_ICONS, relicId)}.webp`;
}

export function getEnemySpritePath(seed: number, isBoss = false): string {
  if (isBoss) return `/assets/npcs/${pick(NPC_SPRITES, seed)}.webp`;
  return `/assets/npcs/${pick(NPC_SPRITES, seed + 3)}.webp`;
}

export function getSkillIconPath(skillId: number): string {
  if (skillId === 1004) return '/assets/icons/skills/1004.webp';
  return `/assets/icons/skills/${pick(SKILL_ICONS, skillId)}.webp`;
}

export function getPagodaSpritePath(): string {
  return BG_ASSETS.tower;
}
