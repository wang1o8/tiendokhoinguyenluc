import { QUALITY_COLORS } from '../../data/palette';
import {
  BG_ASSETS,
  getCauldronIconPath,
  getForgeIconPath,
  getItemIconPath,
  getPagodaSpritePath,
  getPetSpritePath,
  getPlayerPortrait,
  getPlotIconPath,
  getRelicIconPath,
} from '../../data/assets';
import type { CultivationPath, EquipSlotType, Gender, ItemCategory, QualityTier } from '../../types/game';

export interface CultivatorPortraitProps {
  gender: Gender;
  path: CultivationPath;
  pose?: 'meditating' | 'combat';
  level?: number;
  size?: number;
  className?: string;
}

export function CultivatorPortrait({
  gender,
  path,
  pose = 'meditating',
  level = 1,
  size = 96,
  className,
}: CultivatorPortraitProps) {
  const isTi = path === 'ti';
  const auraColor = isTi ? '#d6a64f' : '#4f9e85';
  const src = getPlayerPortrait(gender, path, level);

  return (
    <div
      className={className}
      aria-label={isTi ? 'Luyện Thể Tu Sĩ' : 'Tu Pháp Tu Sĩ'}
      style={{
        width: size,
        height: size,
        position: 'relative',
        borderRadius: '50%',
        overflow: 'hidden',
        flexShrink: 0,
        background: `radial-gradient(circle at 50% 45%, ${auraColor}44, #0f161e 76%)`,
        border: `2px solid ${auraColor}`,
        boxShadow:
          pose === 'combat'
            ? `0 0 14px ${auraColor}88, inset 0 0 10px rgba(0,0,0,0.45)`
            : `0 0 8px ${auraColor}55, inset 0 0 8px rgba(0,0,0,0.35)`,
      }}
    >
      <img
        src={src}
        alt={isTi ? 'Luyện Thể Tu Sĩ' : 'Tu Pháp Tu Sĩ'}
        draggable={false}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          objectPosition: '50% 22%',
          display: 'block',
          filter: pose === 'combat' ? 'contrast(1.06) saturate(1.08)' : undefined,
        }}
      />
    </div>
  );
}

export interface AshramPavilionSvgProps {
  path: CultivationPath;
  tier?: number;
  energyLevel?: number;
  size?: number;
  className?: string;
}

export function AshramPavilionSvg({
  path,
  tier = 1,
  energyLevel,
  size = 110,
  className,
}: AshramPavilionSvgProps) {
  const accent = path === 'ti' ? '#d6a64f' : '#4f9e85';
  const effectiveTier = energyLevel ?? tier;
  const src = effectiveTier >= 3 ? BG_ASSETS.dongfuAlt : BG_ASSETS.dongfu;

  return (
    <div
      className={className}
      aria-label="Động Phủ"
      style={{
        width: size,
        height: size,
        borderRadius: '10px',
        overflow: 'hidden',
        border: `1.5px solid ${accent}99`,
        background: '#131b24',
        position: 'relative',
        flexShrink: 0,
        boxShadow: `0 4px 14px rgba(0,0,0,0.4), 0 0 10px ${accent}33`,
      }}
    >
      <img
        src={src}
        alt="Động Phủ"
        draggable={false}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          objectPosition: 'center',
          display: 'block',
        }}
      />
    </div>
  );
}

export interface PetIllustrationProps {
  petId: number;
  quality?: QualityTier;
  size?: number;
  className?: string;
}

export function PetIllustration({
  petId,
  quality = 'green',
  size = 76,
  className,
}: PetIllustrationProps) {
  const border = QUALITY_COLORS[quality];
  const src = getPetSpritePath(petId);

  return (
    <div
      className={className}
      aria-label="Linh Thú"
      style={{
        width: size,
        height: size,
        borderRadius: '10px',
        overflow: 'hidden',
        border: `1.5px solid ${border}`,
        background: `radial-gradient(circle at 50% 45%, ${border}30, #111821 78%)`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        boxShadow: `0 0 10px ${border}33`,
      }}
    >
      <img
        src={src}
        alt="Linh Thú"
        draggable={false}
        style={{
          width: '94%',
          height: '94%',
          objectFit: 'contain',
          display: 'block',
        }}
      />
    </div>
  );
}

export interface RelicIconSvgProps {
  relicId?: number;
  gubaoId?: number;
  quality?: QualityTier;
  size?: number;
  className?: string;
}

export function RelicIconSvg({
  relicId,
  gubaoId,
  quality = 'orange',
  size = 54,
  className,
}: RelicIconSvgProps) {
  const border = QUALITY_COLORS[quality];
  const src = getRelicIconPath(gubaoId ?? relicId ?? 0);

  return (
    <div
      className={className}
      aria-label="Cổ Bảo"
      style={{
        width: size,
        height: size,
        borderRadius: '10px',
        overflow: 'hidden',
        border: `1.5px solid ${border}`,
        background: `radial-gradient(circle at 50% 50%, ${border}33, #111821 80%)`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      <img
        src={src}
        alt="Cổ Bảo"
        draggable={false}
        style={{
          width: '88%',
          height: '88%',
          objectFit: 'contain',
          display: 'block',
        }}
      />
    </div>
  );
}

export function CauldronSvg({
  active = false,
  size = 110,
  className,
}: {
  active?: boolean;
  size?: number;
  className?: string;
}) {
  return (
    <div
      className={className}
      aria-label="Đan Lô"
      style={{
        width: size,
        height: size,
        borderRadius: '12px',
        overflow: 'hidden',
        background: active
          ? 'radial-gradient(circle at 50% 60%, rgba(235,192,70,0.35), rgba(16,23,30,0.9) 75%)'
          : 'radial-gradient(circle at 50% 50%, rgba(79,158,133,0.22), rgba(16,23,30,0.9) 75%)',
        border: `1.5px solid ${active ? '#ebc046' : '#4f9e85'}`,
        boxShadow: active ? '0 0 18px rgba(235,192,70,0.45)' : undefined,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      <img
        src={getCauldronIconPath(active ? 1 : 0)}
        alt="Đan Lô"
        draggable={false}
        style={{
          width: '86%',
          height: '86%',
          objectFit: 'contain',
          display: 'block',
          filter: active ? 'brightness(1.12) drop-shadow(0 0 8px rgba(235,192,70,0.65))' : undefined,
        }}
      />
    </div>
  );
}

export function ForgeAnvilSvg({
  active = false,
  size = 110,
  className,
}: {
  active?: boolean;
  size?: number;
  className?: string;
}) {
  return (
    <div
      className={className}
      aria-label="Lò Rèn"
      style={{
        width: size,
        height: size,
        borderRadius: '12px',
        overflow: 'hidden',
        background: active
          ? 'radial-gradient(circle at 50% 60%, rgba(232,126,38,0.38), rgba(16,23,30,0.92) 75%)'
          : 'radial-gradient(circle at 50% 50%, rgba(214,166,79,0.2), rgba(16,23,30,0.92) 75%)',
        border: `1.5px solid ${active ? '#e87e26' : '#d6a64f'}`,
        boxShadow: active ? '0 0 18px rgba(232,126,38,0.45)' : undefined,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      <img
        src={getForgeIconPath()}
        alt="Lò Rèn"
        draggable={false}
        style={{
          width: '84%',
          height: '84%',
          objectFit: 'contain',
          display: 'block',
          filter: active ? 'brightness(1.12) drop-shadow(0 0 8px rgba(232,126,38,0.7))' : undefined,
        }}
      />
    </div>
  );
}

export function PagodaSvg({
  floor = 1,
  size = 120,
  className,
}: {
  floor?: number;
  size?: number;
  className?: string;
}) {
  return (
    <div
      className={className}
      aria-label={`Trấn Yêu Tháp Tầng ${floor}`}
      style={{
        width: size,
        height: size,
        borderRadius: '12px',
        overflow: 'hidden',
        border: '1.5px solid rgba(214,166,79,0.65)',
        background: '#111620',
        position: 'relative',
        flexShrink: 0,
        boxShadow: '0 4px 16px rgba(0,0,0,0.5)',
      }}
    >
      <img
        src={getPagodaSpritePath()}
        alt={`Trấn Yêu Tháp Tầng ${floor}`}
        draggable={false}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          objectPosition: '50% 35%',
          display: 'block',
        }}
      />
      <span
        style={{
          position: 'absolute',
          bottom: 4,
          right: 6,
          fontSize: '0.7rem',
          fontWeight: 700,
          color: '#ebc046',
          background: 'rgba(12,16,22,0.82)',
          padding: '1px 6px',
          borderRadius: '999px',
          border: '1px solid rgba(214,166,79,0.45)',
        }}
      >
        T{floor}
      </span>
    </div>
  );
}

export function HerbPlotSvg({
  state,
  status,
  progress = 0,
  progressPct,
  seedId = 0,
  size = 78,
  className,
}: {
  state?: 'empty' | 'growing' | 'ready' | 'locked';
  status?: 'empty' | 'growing' | 'ready' | 'locked';
  progress?: number;
  progressPct?: number;
  seedId?: number | null;
  size?: number;
  className?: string;
}) {
  const effectiveState = status ?? state ?? 'empty';
  const effectiveProgress = progressPct !== undefined ? progressPct / 100 : progress;
  const safeSeed = seedId ?? 0;
  const border =
    effectiveState === 'ready'
      ? '#ebc046'
      : effectiveState === 'growing'
        ? '#4f9e85'
        : effectiveState === 'locked'
          ? 'rgba(180,180,180,0.22)'
          : 'rgba(214,166,79,0.35)';

  return (
    <div
      className={className}
      aria-label={
        effectiveState === 'ready'
          ? 'Linh Dược Đã Chín'
          : effectiveState === 'growing'
            ? 'Đang Sinh Trưởng'
            : effectiveState === 'locked'
              ? 'Chưa Mở Khóa'
              : 'Đất Trống'
      }
      style={{
        width: size,
        height: size,
        borderRadius: '10px',
        overflow: 'hidden',
        border: `1.5px solid ${border}`,
        background: '#131b21',
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        boxShadow: effectiveState === 'ready' ? '0 0 12px rgba(235,192,70,0.45)' : undefined,
      }}
    >
      <img
        src={
          effectiveState === 'empty' || effectiveState === 'locked'
            ? getPlotIconPath(safeSeed)
            : getItemIconPath(safeSeed || 63001, 'herb')
        }
        alt={effectiveState === 'empty' || effectiveState === 'locked' ? 'Đất Trống' : 'Linh Dược'}
        draggable={false}
        style={{
          width:
            effectiveState === 'empty' || effectiveState === 'locked'
              ? '100%'
              : `${Math.round(58 + effectiveProgress * 32)}%`,
          height:
            effectiveState === 'empty' || effectiveState === 'locked'
              ? '100%'
              : `${Math.round(58 + effectiveProgress * 32)}%`,
          objectFit: effectiveState === 'empty' || effectiveState === 'locked' ? 'cover' : 'contain',
          display: 'block',
          opacity: effectiveState === 'locked' ? 0.3 : effectiveState === 'empty' ? 0.65 : 1,
          filter: effectiveState === 'ready' ? 'drop-shadow(0 0 6px rgba(235,192,70,0.8))' : undefined,
        }}
      />
    </div>
  );
}

export function ItemIconSvg({
  itemId,
  category,
  slotType,
  quality = 'white',
  size = 40,
  className,
}: {
  itemId: number;
  category: ItemCategory;
  slotType?: EquipSlotType;
  quality?: QualityTier;
  size?: number;
  className?: string;
}) {
  const border = QUALITY_COLORS[quality];
  const src = getItemIconPath(itemId, category, slotType);

  return (
    <div
      className={className}
      aria-label={`Vật phẩm ${itemId}`}
      style={{
        width: size,
        height: size,
        borderRadius: '8px',
        overflow: 'hidden',
        border: `1.5px solid ${border}`,
        background: `radial-gradient(circle at 50% 45%, ${border}2c, #111821 82%)`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      <img
        src={src}
        alt={`Vật phẩm ${itemId}`}
        draggable={false}
        style={{
          width: '88%',
          height: '88%',
          objectFit: 'contain',
          display: 'block',
        }}
      />
    </div>
  );
}
