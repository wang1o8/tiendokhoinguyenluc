import type { QualityTier } from '../types/game';

/**
 * Exact item & gear quality hex colors from const.lua (`nhatniem.zip`).
 */
export const QUALITY_COLORS: Record<QualityTier, string> = {
  white: '#bababa',
  green: '#81c156',
  blue: '#64b0dc',
  purple: '#b86efb',
  orange: '#ebc046',
  red: '#c5423e',
};

/**
 * Official Vietnamese quality labels.
 */
export const QUALITY_LABELS: Record<QualityTier, string> = {
  white: 'Hạ Phẩm',
  green: 'Trung Phẩm',
  blue: 'Thượng Phẩm',
  purple: 'Cực Phẩm',
  orange: 'Thần Phẩm',
  red: 'Tiên Phẩm',
};

export const QUALITY_ORDER: QualityTier[] = ['white', 'green', 'blue', 'purple', 'orange', 'red'];

/**
 * Thủy Mặc Tiên Hiệp UI theme tokens.
 */
export const THEME_TOKENS = {
  inkVoid: '#141c24',
  parchmentLight: '#efe5cc',
  inkBorder: '#23201b',
  imperialGold: '#d6a64f',
  jadeGreen: '#4f9e85',
  crimsonSeal: '#b83c36',
  slateMist: '#263442',
  parchmentMid: '#e2d4b0',
  textDark: '#23201b',
  textLight: '#efe5cc',
} as const;
