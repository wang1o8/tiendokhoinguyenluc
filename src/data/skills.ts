import type { CultivationPath, QualityTier, StatModifiers } from '../types/game';
import type { AnimState } from '../types/events';

export interface ActiveSkillDef {
  id: number;
  name: string;
  category: 'hpmp' | 'ti' | 'fa' | 'fabao';
  cooldownSec: number;
  mpCost: number;
  multiplier: number;
  shieldPct?: number;
  anim: AnimState;
  vfxStart: string;
  vfxHit?: string;
  sfxEngage: string;
  sfxHit?: string;
  deathDissolve?: 'fire' | 'ice';
  unlockLevel: number;
  upgradeLinhThachBase: number;
  upgradeCongPhapDiemBase: number;
  description: string;
}

export interface InnerSkillDef {
  id: number;
  name: string;
  rank: number;
  quality: QualityTier;
  reqLevel: number;
  prereq?: { id: number; level: number };
  maxLevel: number;
  learnLinhThach: number;
  learnYeuQuyet: number;
  upgradeCongPhapDiemBase: number;
  perLevelStats: StatModifiers;
  description: string;
}

export interface PetDef {
  id: number;
  name: string;
  quality: QualityTier;
  role: string;
  skillName: string;
  atkType: CultivationPath;
  attackIntervalMs: number;
  damageMultiplier: number;
  unlockStoneCost: number;
  baseStats: StatModifiers;
  perLevelStats: StatModifiers;
  description: string;
}

export interface GubaoDef {
  id: number;
  name: string;
  quality: QualityTier;
  suitId?: number;
  suitName?: string;
  baseStats: StatModifiers;
  perStarStats: StatModifiers;
  acquireCostCoDuyen: number;
  description: string;
}

export const ACTIVE_SKILLS: ActiveSkillDef[] = [
  {
    id: 1000,
    name: 'Tấn Công Thường',
    category: 'hpmp',
    cooldownSec: 0.5,
    mpCost: 0,
    multiplier: 1.0,
    anim: 'casting_phys',
    vfxStart: 'bullet_fist',
    vfxHit: 'hit1',
    sfxEngage: 'sfx_skill_normalAttack',
    sfxHit: 'sfx_skill_normalAttack',
    unlockLevel: 1,
    upgradeLinhThachBase: 50,
    upgradeCongPhapDiemBase: 10,
    description: 'Chiêu thức cơ bản xuất kích liên hoàn, không tiêu hao Chân Nguyên.',
  },
  {
    id: 1001,
    name: 'Ngự Kiếm Thuật',
    category: 'hpmp',
    cooldownSec: 3,
    mpCost: 1,
    multiplier: 1.35,
    anim: 'casting_sword',
    vfxStart: 'slash1',
    vfxHit: 'hit1',
    sfxEngage: 'sfx_skill_normalAttack',
    sfxHit: 'sfx_skill_normalAttack',
    unlockLevel: 1,
    upgradeLinhThachBase: 120,
    upgradeCongPhapDiemBase: 20,
    description: 'Ngưng tụ linh khí ngự kiếm trảm địch, thích hợp cả Luyện Thể lẫn Tu Pháp.',
  },
  {
    id: 2000,
    name: 'Trường Quyền',
    category: 'ti',
    cooldownSec: 6,
    mpCost: 1,
    multiplier: 1.65,
    anim: 'casting_phys',
    vfxStart: 'bullet_fist',
    vfxHit: 'hit_pong',
    sfxEngage: 'sfx_skill_normalAttack',
    sfxHit: 'sfx_skill_normalAttack',
    unlockLevel: 2,
    upgradeLinhThachBase: 200,
    upgradeCongPhapDiemBase: 30,
    description: 'Quyền kình cương mãnh đánh thẳng vào yếu huyệt đối thủ.',
  },
  {
    id: 2001,
    name: 'La Hán Quyền',
    category: 'ti',
    cooldownSec: 15,
    mpCost: 1,
    multiplier: 2.45,
    anim: 'casting_phys',
    vfxStart: 'bullet_fist',
    vfxHit: 'hit_pong',
    sfxEngage: 'sfx_skill_normalAttack',
    sfxHit: 'sfx_skill_normalAttack',
    unlockLevel: 5,
    upgradeLinhThachBase: 500,
    upgradeCongPhapDiemBase: 60,
    description: 'Thể tu tuyệt học bùng phát lực đạo La Hán áp chế yêu ma.',
  },
  {
    id: 2004,
    name: 'Cửu Dương Thần Chưởng',
    category: 'ti',
    cooldownSec: 6,
    mpCost: 1,
    multiplier: 1.85,
    anim: 'casting_phys',
    vfxStart: 'slash2',
    vfxHit: 'hit2',
    sfxEngage: 'sfx_skill_normalAttack',
    sfxHit: 'sfx_skill_fireball_hit',
    unlockLevel: 10,
    upgradeLinhThachBase: 1200,
    upgradeCongPhapDiemBase: 110,
    description: 'Chưởng phong dương cương cuồn cuộn thiêu đốt đối thủ.',
  },
  {
    id: 2013,
    name: 'Liệt Hỏa Sát',
    category: 'ti',
    cooldownSec: 6,
    mpCost: 1,
    multiplier: 2.1,
    anim: 'casting_spell',
    vfxStart: 'fireball',
    vfxHit: 'explode',
    sfxEngage: 'sfx_skill_fireball_engage',
    sfxHit: 'sfx_skill_fireball_hit',
    deathDissolve: 'fire',
    unlockLevel: 14,
    upgradeLinhThachBase: 2500,
    upgradeCongPhapDiemBase: 180,
    description: 'Kích phát hỏa sát tinh huyết, nổ tung liệt diễm thiêu rụi kẻ địch.',
  },
  {
    id: 3001,
    name: 'Tiểu Hỏa Cầu Thuật',
    category: 'fa',
    cooldownSec: 5,
    mpCost: 2,
    multiplier: 1.6,
    anim: 'casting_spell',
    vfxStart: 'fireball',
    vfxHit: 'hit2',
    sfxEngage: 'sfx_skill_fireball_engage',
    sfxHit: 'sfx_skill_fireball_hit',
    deathDissolve: 'fire',
    unlockLevel: 2,
    upgradeLinhThachBase: 200,
    upgradeCongPhapDiemBase: 30,
    description: 'Ngưng tụ Chân Nguyên hóa thành cầu lửa oanh kích từ xa.',
  },
  {
    id: 3004,
    name: 'Thiên Kiếp Thiểm Điện',
    category: 'fa',
    cooldownSec: 8,
    mpCost: 3,
    multiplier: 2.2,
    anim: 'casting_spell',
    vfxStart: 'thunder1',
    vfxHit: 'hit2',
    sfxEngage: 'SFX_Thunder_fb_1',
    sfxHit: 'sfx_skill_fireball_hit',
    unlockLevel: 8,
    upgradeLinhThachBase: 900,
    upgradeCongPhapDiemBase: 90,
    description: 'Dẫn động thiên lôi giáng xuống đầu yêu thú.',
  },
  {
    id: 3005,
    name: 'Ngũ Lôi Oanh Đỉnh',
    category: 'fa',
    cooldownSec: 12,
    mpCost: 5,
    multiplier: 2.85,
    anim: 'casting_spell',
    vfxStart: 'thunder1',
    vfxHit: 'explode',
    sfxEngage: 'SFX_Thunder_fb_5',
    sfxHit: 'SFX_Thunder_fb_9',
    unlockLevel: 15,
    upgradeLinhThachBase: 3200,
    upgradeCongPhapDiemBase: 220,
    description: 'Triệu hoán ngũ phương thần lôi oanh tạc hủy diệt.',
  },
  {
    id: 4025,
    name: 'Ấn Sấm Sét',
    category: 'fabao',
    cooldownSec: 18,
    mpCost: 4,
    multiplier: 3.1,
    anim: 'casting_sword',
    vfxStart: 'thunder1',
    vfxHit: 'explode',
    sfxEngage: 'SFX_Thunder_fb_3',
    sfxHit: 'SFX_Thunder_fb_7',
    unlockLevel: 12,
    upgradeLinhThachBase: 2200,
    upgradeCongPhapDiemBase: 160,
    description: 'Thôi động Pháp Bảo Ấn Sấm Sét giáng lôi ấn trấn áp cường địch.',
  },
  {
    id: 4004,
    name: 'Tiểu Linh Khiên',
    category: 'fabao',
    cooldownSec: 20,
    mpCost: 4,
    multiplier: 0,
    shieldPct: 0.25,
    anim: 'casting_spell',
    vfxStart: 'attack_buff',
    sfxEngage: 'UI_TakePill_fb',
    unlockLevel: 6,
    upgradeLinhThachBase: 600,
    upgradeCongPhapDiemBase: 70,
    description: 'Tạo hộ thuẫn linh lực tương đương 25% Khí Huyết tối đa, hấp thụ sát thương.',
  },
];

export const INNER_SKILLS: InnerSkillDef[] = [
  {
    id: 1001,
    name: 'Trường Sinh Quyết',
    rank: 1,
    quality: 'green',
    reqLevel: 1,
    maxLevel: 10,
    learnLinhThach: 100,
    learnYeuQuyet: 0,
    upgradeCongPhapDiemBase: 30,
    perLevelStats: { hp_max_pct: 5, exp_rate_pct: 3 },
    description: 'Tăng 5% Khí Huyết tối đa và 3% tốc độ hấp thu linh khí mỗi tầng.',
  },
  {
    id: 1002,
    name: 'Tam Hoa Tụ Đỉnh',
    rank: 2,
    quality: 'blue',
    reqLevel: 6,
    prereq: { id: 1001, level: 4 },
    maxLevel: 10,
    learnLinhThach: 800,
    learnYeuQuyet: 1,
    upgradeCongPhapDiemBase: 80,
    perLevelStats: { mp_max_pct: 6, hp_attack_pct: 5, mp_attack_pct: 5 },
    description: 'Tăng 6% Chân Nguyên tối đa và 5% Vật Công / Pháp Công mỗi tầng.',
  },
  {
    id: 1003,
    name: 'Cải Lão Hoàn Đồng',
    rank: 2,
    quality: 'blue',
    reqLevel: 9,
    maxLevel: 10,
    learnLinhThach: 1500,
    learnYeuQuyet: 1,
    upgradeCongPhapDiemBase: 120,
    perLevelStats: { defense_pct: 6, recovery_pct: 2, recovery_hp: 15, recovery_mp: 10 },
    description: 'Tăng 6% Vật/Pháp Phòng và 2% hồi phục mỗi tầng.',
  },
  {
    id: 1004,
    name: 'Càn Dương Quyết',
    rank: 3,
    quality: 'purple',
    reqLevel: 12,
    maxLevel: 10,
    learnLinhThach: 4500,
    learnYeuQuyet: 2,
    upgradeCongPhapDiemBase: 240,
    perLevelStats: { crit_chance: 100, hp_attack_pct: 8 },
    description: 'Tăng 100 Bạo Kích và 8% Vật Công mỗi tầng.',
  },
  {
    id: 1005,
    name: 'Thiên Cương',
    rank: 3,
    quality: 'purple',
    reqLevel: 14,
    maxLevel: 10,
    learnLinhThach: 8000,
    learnYeuQuyet: 3,
    upgradeCongPhapDiemBase: 360,
    perLevelStats: { mp_attack_pct: 8, exp_rate_pct: 5 },
    description: 'Tăng 8% Pháp Công và 5% tốc độ tu luyện mỗi tầng.',
  },
  {
    id: 1006,
    name: 'Hỗn Nguyên Nhất Khí',
    rank: 3,
    quality: 'purple',
    reqLevel: 15,
    maxLevel: 10,
    learnLinhThach: 15000,
    learnYeuQuyet: 4,
    upgradeCongPhapDiemBase: 550,
    perLevelStats: { hp_max_pct: 10, mp_max_pct: 10 },
    description: 'Song tu bảo điển: tăng 10% Khí Huyết và 10% Chân Nguyên tối đa mỗi tầng.',
  },
  {
    id: 1007,
    name: 'Ngưng Thần Thuật',
    rank: 4,
    quality: 'orange',
    reqLevel: 18,
    maxLevel: 10,
    learnLinhThach: 40000,
    learnYeuQuyet: 6,
    upgradeCongPhapDiemBase: 950,
    perLevelStats: { crit_damage: 10, exp_rate_pct: 6 },
    description: 'Tăng 10% Sát thương Bạo Kích và 6% tốc độ hấp thu linh khí mỗi tầng.',
  },
  {
    id: 1008,
    name: 'Cửu Chuyển Thần Công',
    rank: 4,
    quality: 'orange',
    reqLevel: 21,
    maxLevel: 10,
    learnLinhThach: 95000,
    learnYeuQuyet: 10,
    upgradeCongPhapDiemBase: 1600,
    perLevelStats: { all_base_bonus_addition: 12 },
    description: 'Chí cao công pháp Nhân Giới: tăng 12% toàn bộ thuộc tính cơ bản mỗi tầng.',
  },
];

export const PETS_CATALOG: PetDef[] = [
  {
    id: 81000,
    name: 'Tử Viêm Sư',
    quality: 'purple',
    role: 'Đơn Thể Bộc Phát',
    skillName: 'Tử Viêm Nộ Hống',
    atkType: 'ti',
    attackIntervalMs: 3200,
    damageMultiplier: 1.4,
    unlockStoneCost: 5,
    baseStats: { hp_attack: 180, crit_chance: 80, hp_max: 600 },
    perLevelStats: { hp_attack: 65, crit_chance: 20, hp_max: 240 },
    description: 'Sư tử thần hỏa tung đòn bộc phát dữ dội.',
  },
  {
    id: 81001,
    name: 'U Minh Giao',
    quality: 'purple',
    role: 'Pháp Thuật Độc Sát',
    skillName: 'U Minh Huyền Lôi',
    atkType: 'fa',
    attackIntervalMs: 3500,
    damageMultiplier: 1.45,
    unlockStoneCost: 8,
    baseStats: { mp_attack: 200, pierce: 30, mp_max: 600 },
    perLevelStats: { mp_attack: 70, pierce: 10, mp_max: 240 },
    description: 'Giao long âm hàn thi triển pháp thuật xuyên phá.',
  },
  {
    id: 81002,
    name: 'Huyền Linh Quy',
    quality: 'blue',
    role: 'Hộ Thuẫn Phòng Ngự',
    skillName: 'Huyền Giáp Hộ Chủ',
    atkType: 'ti',
    attackIntervalMs: 4200,
    damageMultiplier: 0.9,
    unlockStoneCost: 3,
    baseStats: { hp_defense: 120, mp_defense: 120, hp_max: 1200 },
    perLevelStats: { hp_defense: 40, mp_defense: 40, hp_max: 450 },
    description: 'Linh quy ngàn năm gia cố phòng ngự và Khí Huyết hộ chủ.',
  },
  {
    id: 81003,
    name: 'Vũ Huyền Xà',
    quality: 'purple',
    role: 'Bạo Kích Né Tránh',
    skillName: 'Huyền Ảnh Đột Tập',
    atkType: 'ti',
    attackIntervalMs: 2600,
    damageMultiplier: 1.2,
    unlockStoneCost: 8,
    baseStats: { hp_dodge: 160, mp_dodge: 160, crit_chance: 120, hp_hitrate: 160 },
    perLevelStats: { hp_dodge: 45, mp_dodge: 45, crit_chance: 30, hp_hitrate: 45 },
    description: 'Linh xà nhanh nhẹn tăng Bạo Kích và Tránh Né.',
  },
  {
    id: 81004,
    name: 'Ngọc Nhãn Hồ',
    quality: 'orange',
    role: 'Pháp Thuật Tụ Linh',
    skillName: 'Ngọc Nhãn Thiên Hỏa',
    atkType: 'fa',
    attackIntervalMs: 2900,
    damageMultiplier: 1.55,
    unlockStoneCost: 12,
    baseStats: { mp_attack: 260, mp_max: 900, exp_rate_pct: 8 },
    perLevelStats: { mp_attack: 95, mp_max: 350, exp_rate_pct: 1 },
    description: 'Hồ ly thượng cổ tăng Pháp Công và tốc độ tụ linh tu luyện.',
  },
];

export const SUIT_TU_TUONG_ID = 1003;
export const SUIT_TU_TUONG_BONUSES = {
  twoPiece: { hp_attack_pct: 8, mp_attack_pct: 8, exp_rate_pct: 8 } as StatModifiers,
  fourPiece: { hp_attack_pct: 18, mp_attack_pct: 18, exp_rate_pct: 18, all_base_bonus_addition: 8 } as StatModifiers,
};

export const GUBAO_CATALOG: GubaoDef[] = [
  {
    id: 91000,
    name: 'Nhiếp Âm Phá Hồn Linh',
    quality: 'purple',
    baseStats: { mp_attack: 350, hp_hitrate: 120, mp_hitrate: 120 },
    perStarStats: { mp_attack: 220, hp_hitrate: 60, mp_hitrate: 60 },
    acquireCostCoDuyen: 80,
    description: 'Linh đang cổ xưa nhiếp hồn đoạt phách, gia tăng Pháp Công và Đánh Trúng.',
  },
  {
    id: 91001,
    name: 'Vòng Tay Kim Cương Vô Bụi',
    quality: 'purple',
    baseStats: { hp_defense: 140, mp_defense: 140, crit_resistance: 180 },
    perStarStats: { hp_defense: 85, mp_defense: 85, crit_resistance: 90 },
    acquireCostCoDuyen: 80,
    description: 'Phật bảo bất hoại hộ thể, tăng mạnh Phòng Ngự và Hội Kháng.',
  },
  {
    id: 91002,
    name: 'Dao Quang Linh Ngọc',
    quality: 'orange',
    suitId: SUIT_TU_TUONG_ID,
    suitName: 'Tứ Tượng Cổ Bảo',
    baseStats: { hp_max: 2500, mp_max: 1500, exp_rate_pct: 5 },
    perStarStats: { hp_max: 1400, mp_max: 800, exp_rate_pct: 2 },
    acquireCostCoDuyen: 120,
    description: 'Thành phần bộ Tứ Tượng: tụ hội linh quang dưỡng mệnh.',
  },
  {
    id: 91003,
    name: 'Nhẫn Cổ Tử Vi',
    quality: 'orange',
    suitId: SUIT_TU_TUONG_ID,
    suitName: 'Tứ Tượng Cổ Bảo',
    baseStats: { hp_attack: 420, mp_attack: 420, crit_chance: 150 },
    perStarStats: { hp_attack: 260, mp_attack: 260, crit_chance: 75 },
    acquireCostCoDuyen: 120,
    description: 'Thành phần bộ Tứ Tượng: ẩn chứa tinh hoa Tử Vi Tinh Đẩu.',
  },
  {
    id: 91004,
    name: 'Thái Bạch Cửu Kiếm',
    quality: 'orange',
    suitId: SUIT_TU_TUONG_ID,
    suitName: 'Tứ Tượng Cổ Bảo',
    baseStats: { hp_attack: 600, crit_damage: 15, benyuan_skill_damage: 8 },
    perStarStats: { hp_attack: 340, crit_damage: 6, benyuan_skill_damage: 4 },
    acquireCostCoDuyen: 140,
    description: 'Thành phần bộ Tứ Tượng: cửu kiếm hợp nhất phá vạn pháp.',
  },
  {
    id: 91005,
    name: 'Cô Đăng Mê Hoặc',
    quality: 'orange',
    suitId: SUIT_TU_TUONG_ID,
    suitName: 'Tứ Tượng Cổ Bảo',
    baseStats: { mp_attack: 600, hp_dodge: 180, mp_dodge: 180 },
    perStarStats: { mp_attack: 340, hp_dodge: 90, mp_dodge: 90 },
    acquireCostCoDuyen: 140,
    description: 'Thành phần bộ Tứ Tượng: ánh đèn u huyền nhiễu loạn tâm thần địch.',
  },
  {
    id: 91006,
    name: 'Huyền Kim Hồ Lô',
    quality: 'purple',
    baseStats: { recovery_hp: 40, recovery_mp: 30, hp_max: 1800 },
    perStarStats: { recovery_hp: 25, recovery_mp: 20, hp_max: 1100 },
    acquireCostCoDuyen: 70,
    description: 'Hồ lô chứa linh dịch giúp liên tục hồi phục sinh lực trong trận.',
  },
  {
    id: 91007,
    name: 'Tụ Linh Ngọc Bích',
    quality: 'purple',
    baseStats: { exp_rate_pct: 6, mp_max: 1600, endurance: 120 },
    perStarStats: { exp_rate_pct: 3, mp_max: 900, endurance: 60 },
    acquireCostCoDuyen: 70,
    description: 'Ngọc bích tụ thiên địa linh khí, thúc đẩy tốc độ tu hành.',
  },
];

export function getActiveSkillDef(id: number): ActiveSkillDef | undefined {
  return ACTIVE_SKILLS.find((s) => s.id === id);
}

export function getInnerSkillDef(id: number): InnerSkillDef | undefined {
  return INNER_SKILLS.find((s) => s.id === id);
}

export function getPetDef(id: number): PetDef | undefined {
  return PETS_CATALOG.find((p) => p.id === id);
}

export function getGubaoDef(id: number): GubaoDef | undefined {
  return GUBAO_CATALOG.find((g) => g.id === id);
}
