import { useState } from 'react';
import { QUALITY_COLORS } from '../../data/palette';
import { CALC_CONSTANTS } from '../../data/realms';
import { ACTIVE_SKILLS, INNER_SKILLS, getActiveSkillDef, getInnerSkillDef } from '../../data/skills';
import { calcCritRatePct, calcHitRatePct } from '../../engine/formulas';
import { countInventoryItem } from '../../engine/crafting';
import { gameStore } from '../../engine/useGameStore';
import type {
  DerivedStats,
  GameState,
  InventoryItem,
  ItemCategory,
  NhanVatSubTab,
} from '../../types/game';
import { InkCard, QualityBadge, RealmBadge, formatXianxiaNumber } from '../common/UiPrimitives';
import { CultivatorPortrait, ItemIconSvg } from '../svg/XianxiaArt';

export interface NhanVatTabProps {
  state: GameState;
  derived: DerivedStats;
  subTab: NhanVatSubTab;
  onSelectSubTab: (sub: NhanVatSubTab) => void;
  onOpenCombatPower: () => void;
}

const SUB_TABS: Array<{ id: NhanVatSubTab; label: string }> = [
  { id: 'stats', label: 'Thuộc Tính & Trang Bị' },
  { id: 'skill', label: 'Thần Thông' },
  { id: 'inner_skill', label: 'Công Pháp' },
  { id: 'baggage', label: 'Túi Bí Cảnh' },
];

type BagFilter = 'all' | 'equip' | 'pill' | 'material' | 'other';

function matchesFilter(cat: ItemCategory, filter: BagFilter): boolean {
  if (filter === 'all') return true;
  if (filter === 'equip') return cat === 'equip';
  if (filter === 'pill') return cat === 'pill';
  if (filter === 'material') return cat === 'material' || cat === 'herb' || cat === 'seed';
  return cat === 'pet_item' || cat === 'token' || cat === 'book';
}

function summarizeEquipStats(item: InventoryItem): string {
  if (!item.stats) return '';
  const map: Array<[keyof NonNullable<InventoryItem['stats']>, string]> = [
    ['hp_max', 'Khí Huyết'],
    ['mp_max', 'Chân Nguyên'],
    ['hp_attack', 'Vật Công'],
    ['mp_attack', 'Pháp Công'],
    ['hp_defense', 'Vật Phòng'],
    ['mp_defense', 'Pháp Phòng'],
    ['hp_hitrate', 'Đánh Trúng'],
    ['hp_dodge', 'Tránh Né'],
    ['crit_chance', 'Bạo Kích'],
    ['crit_resistance', 'Hội Kháng'],
  ];
  return map
    .filter(([k]) => typeof item.stats?.[k] === 'number' && (item.stats?.[k] ?? 0) > 0)
    .map(([k, label]) => `${label} +${item.stats?.[k]}`)
    .join(' · ');
}

export function NhanVatTab({
  state,
  derived,
  subTab,
  onSelectSubTab,
  onOpenCombatPower,
}: NhanVatTabProps) {
  const [bagFilter, setBagFilter] = useState<BagFilter>('all');
  const [targetSkillSlot, setTargetSkillSlot] = useState<number>(0);

  const primary = state.cultivation.primaryPath;
  const maxLv = Math.max(state.cultivation.ti.level, state.cultivation.fa.level);
  const unlockedFabaoSlots = CALC_CONSTANTS.fabaoSlotUnlockLevels.filter((lv) => maxLv >= lv).length;

  const hitPct = calcHitRatePct(
    primary === 'ti' ? derived.hp_hitrate : derived.mp_hitrate,
    primary === 'ti' ? derived.hp_dodge : derived.mp_dodge,
  );
  const critPct = calcCritRatePct(derived.crit_chance, derived.crit_resistance);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }} data-testid="nhan-vat-tab">
      <div className="subtab-strip" role="tablist" aria-label="Hồ sơ Nhân Vật">
        {SUB_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={subTab === t.id}
            data-testid={`nhanvat-sub-${t.id}`}
            className={`subtab-btn${subTab === t.id ? ' active' : ''}`}
            onClick={() => onSelectSubTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {subTab === 'stats' && (
        <div className="xianxia-grid-2">
          <InkCard
            title="Thuộc Tính Tu Sĩ"
            extra={
              <button
                type="button"
                className="xianxia-btn"
                onClick={onOpenCombatPower}
                style={{ padding: '4px 10px', fontSize: '0.76rem' }}
              >
                Chiến Lực: {formatXianxiaNumber(derived.combat_capacity)}
              </button>
            }
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '10px' }}>
              <CultivatorPortrait
                gender={state.gender}
                path={primary}
                pose="combat"
                level={state.cultivation[primary].level}
                size={76}
              />
              <div>
                <div style={{ fontWeight: 700, fontSize: '1rem', color: '#efe5cc' }}>{state.daoName}</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginTop: '4px' }}>
                  <RealmBadge
                    path={primary}
                    level={state.cultivation[primary].level}
                    subLayer={state.cultivation[primary].subLayer}
                  />
                </div>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '6px', fontSize: '0.79rem' }}>
              <div>Khí Huyết: <strong style={{ color: '#f87171' }}>{formatXianxiaNumber(derived.hp_max)}</strong></div>
              <div>Chân Nguyên: <strong style={{ color: '#64b0dc' }}>{formatXianxiaNumber(derived.mp_max)}</strong></div>
              <div>Vật Công: <strong style={{ color: '#ebc046' }}>{formatXianxiaNumber(derived.hp_attack)}</strong></div>
              <div>Pháp Công: <strong style={{ color: '#8fd3be' }}>{formatXianxiaNumber(derived.mp_attack)}</strong></div>
              <div>Vật Phòng: <strong>{formatXianxiaNumber(derived.hp_defense)}</strong></div>
              <div>Pháp Phòng: <strong>{formatXianxiaNumber(derived.mp_defense)}</strong></div>
              <div>Đánh Trúng: <strong>{formatXianxiaNumber(derived.hp_hitrate)} ({hitPct}%)</strong></div>
              <div>Tránh Né: <strong>{formatXianxiaNumber(derived.hp_dodge)}</strong></div>
              <div>Bạo Kích: <strong>{formatXianxiaNumber(derived.crit_chance)} ({critPct}%)</strong></div>
              <div>Hội Kháng: <strong>{formatXianxiaNumber(derived.crit_resistance)}</strong></div>
              <div>Hồi Huyết/Khí: <strong>{derived.recovery_hp}/{derived.recovery_mp}</strong></div>
              <div>Tu Luyện +%: <strong style={{ color: '#81c156' }}>+{derived.exp_rate_bonus_pct}%</strong></div>
            </div>
          </InkCard>

          <InkCard title="Trang Bị & Pháp Bảo">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {(
                [
                  ['weapon', 'Vũ Khí', state.equipped.weapon],
                  ['armor', 'Hộ Giáp', state.equipped.armor],
                  ['accessory', 'Sức Phẩm', state.equipped.accessory],
                ] as const
              ).map(([slotKey, label, eq]) => (
                <div
                  key={slotKey}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '8px',
                    padding: '6px 8px',
                    borderRadius: '8px',
                    background: 'rgba(16, 23, 30, 0.72)',
                    border: '1px solid rgba(214, 166, 79, 0.28)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                    {eq ? (
                      <ItemIconSvg itemId={eq.itemId} category="equip" quality={eq.quality} slotType={slotKey} size={36} />
                    ) : (
                      <div style={{ width: '36px', height: '36px', borderRadius: '8px', border: '1px dashed #5a4f3f' }} />
                    )}
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: '0.73rem', color: '#bababa' }}>{label}</div>
                      <div style={{ fontSize: '0.82rem', fontWeight: 700, color: eq ? QUALITY_COLORS[eq.quality] : '#6b7280' }}>
                        {eq ? eq.name : 'Chưa trang bị'}
                      </div>
                      {eq && <div style={{ fontSize: '0.7rem', color: '#e2d4b0' }}>{summarizeEquipStats(eq)}</div>}
                    </div>
                  </div>
                  {eq && (
                    <button
                      type="button"
                      data-testid={`unequip-${slotKey}`}
                      className="xianxia-btn xianxia-btn-ink"
                      onClick={() => gameStore.unequipSlot(slotKey)}
                      style={{ fontSize: '0.72rem', padding: '4px 8px' }}
                    >
                      Tháo
                    </button>
                  )}
                </div>
              ))}

              <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#ebc046', marginTop: '4px' }}>
                Ô Pháp Bảo ({unlockedFabaoSlots}/6 đã mở)
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '6px' }}>
                {state.equipped.fabao.map((fb, idx) => {
                  const reqLv = CALC_CONSTANTS.fabaoSlotUnlockLevels[idx];
                  const unlocked = maxLv >= reqLv;
                  return (
                    <div
                      key={idx}
                      style={{
                        padding: '6px',
                        borderRadius: '8px',
                        background: 'rgba(16, 23, 30, 0.72)',
                        border: `1px solid ${fb ? QUALITY_COLORS[fb.quality] : 'rgba(214, 166, 79, 0.22)'}`,
                        fontSize: '0.73rem',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ color: '#bababa' }}>Pháp Bảo #{idx + 1}</span>
                        {fb && (
                          <button
                            type="button"
                            className="xianxia-btn xianxia-btn-ink"
                            onClick={() => gameStore.unequipSlot('fabao', idx)}
                            style={{ padding: '1px 6px', fontSize: '0.68rem' }}
                          >
                            Tháo
                          </button>
                        )}
                      </div>
                      <div style={{ fontWeight: 700, marginTop: '2px', color: fb ? QUALITY_COLORS[fb.quality] : '#9ca3af' }}>
                        {!unlocked ? `Mở ở cấp ${reqLv}` : fb ? fb.name : 'Trống'}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </InkCard>
        </div>
      )}

      {subTab === 'skill' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }} data-testid="skills-panel">
          <InkCard title="Bộ Thần Thông Xuất Trận (6 Ô)" extra={<span style={{ fontSize: '0.75rem', color: '#e2d4b0' }}>Chọn ô đích: Ô #{targetSkillSlot + 1}</span>}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '6px' }}>
              {state.skills.equippedLoadout.map((sid, idx) => {
                const sdef = sid ? getActiveSkillDef(sid) : null;
                const isSelected = targetSkillSlot === idx;
                return (
                  <button
                    key={idx}
                    type="button"
                    data-testid={`skill-slot-config-${idx}`}
                    onClick={() => setTargetSkillSlot(idx)}
                    style={{
                      padding: '8px 6px',
                      borderRadius: '8px',
                      border: isSelected ? '2px solid #ebc046' : '1px solid rgba(214, 166, 79, 0.35)',
                      background: isSelected ? 'rgba(214, 166, 79, 0.16)' : 'rgba(16, 23, 30, 0.8)',
                      color: '#efe5cc',
                      fontFamily: 'inherit',
                      fontSize: '0.76rem',
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                  >
                    <div style={{ color: '#bababa', fontSize: '0.68rem' }}>Ô #{idx + 1}</div>
                    <div style={{ fontWeight: 700, color: sdef ? '#ebc046' : '#6b7280' }}>
                      {sdef ? sdef.name : 'Trống'}
                    </div>
                  </button>
                );
              })}
            </div>
          </InkCard>

          <div className="xianxia-grid-2">
            {ACTIVE_SKILLS.map((skill) => {
              const curLv = state.skills.learnedSkills[skill.id] ?? 0;
              const ltCost = Math.round(skill.upgradeLinhThachBase * Math.pow(1.35, curLv));
              const cpdCost = Math.round(skill.upgradeCongPhapDiemBase * Math.pow(1.25, curLv));
              const isEquipped = state.skills.equippedLoadout.includes(skill.id);

              return (
                <InkCard
                  key={skill.id}
                  title={skill.name}
                  extra={<span className="currency-pill">{curLv > 0 ? `Tầng ${curLv}` : `Mở Cấp ${skill.unlockLevel}`}</span>}
                >
                  <div style={{ fontSize: '0.75rem', color: '#e2d4b0', marginBottom: '6px' }}>
                    {skill.description}
                  </div>
                  <div style={{ fontSize: '0.74rem', marginBottom: '8px' }}>
                    Hệ số: <strong>{skill.shieldPct ? `Khiên ${skill.shieldPct * 100}% HP` : `${skill.multiplier}×`}</strong> ·{' '}
                    CD: <strong>{skill.cooldownSec}s</strong> · Tiêu hao: <strong>{skill.mpCost} MP</strong>
                  </div>
                  <div style={{ fontSize: '0.73rem', color: '#bababa', marginBottom: '8px' }}>
                    Chi phí nâng cấp: {formatXianxiaNumber(ltCost)} LT + {formatXianxiaNumber(cpdCost)} Công Pháp Điểm
                  </div>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button
                      type="button"
                      data-testid={`upgrade-skill-${skill.id}`}
                      className="xianxia-btn"
                      onClick={() => gameStore.learnOrUpgradeSkill(skill.id)}
                      style={{ flex: 1, fontSize: '0.76rem' }}
                    >
                      {curLv === 0 ? 'Lĩnh Ngộ' : 'Nâng Cấp'}
                    </button>
                    {curLv > 0 && (
                      <button
                        type="button"
                        data-testid={`equip-skill-${skill.id}`}
                        className="xianxia-btn xianxia-btn-jade"
                        onClick={() => gameStore.equipSkillToSlot(skill.id, targetSkillSlot)}
                        style={{ flex: 1, fontSize: '0.76rem' }}
                      >
                        {isEquipped ? `Đặt Vào Ô #${targetSkillSlot + 1}` : `Trang Bị Ô #${targetSkillSlot + 1}`}
                      </button>
                    )}
                  </div>
                </InkCard>
              );
            })}
          </div>
        </div>
      )}

      {subTab === 'inner_skill' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }} data-testid="inner-skills-panel">
          <InkCard title="Tàng Thư Công Pháp">
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', fontSize: '0.82rem' }}>
              <span>
                Yếu Quyết Công Pháp:{' '}
                <strong style={{ color: '#64b0dc' }}>{countInventoryItem(state.inventory, 62400)}</strong>
              </span>
              <span>
                Công Pháp Điểm:{' '}
                <strong style={{ color: '#ebc046' }}>{formatXianxiaNumber(state.currencies.congPhapDiem)}</strong>
              </span>
            </div>
          </InkCard>

          <div className="xianxia-grid-2">
            {INNER_SKILLS.map((book) => {
              const curLv = state.skills.innerSkills[book.id] ?? 0;
              const prereqName = book.prereq ? getInnerSkillDef(book.prereq.id)?.name : null;
              const cpdCost = book.upgradeCongPhapDiemBase * Math.max(1, curLv);

              return (
                <InkCard
                  key={book.id}
                  title={<span style={{ color: QUALITY_COLORS[book.quality] }}>{book.name}</span>}
                  extra={<QualityBadge quality={book.quality} label={`Tầng ${curLv}/${book.maxLevel}`} />}
                >
                  <div style={{ fontSize: '0.75rem', color: '#e2d4b0', marginBottom: '6px' }}>
                    {book.description}
                  </div>
                  <div style={{ fontSize: '0.73rem', color: '#bababa', marginBottom: '8px' }}>
                    Yêu cầu: Cấp {book.reqLevel}
                    {book.prereq ? ` · ${prereqName} Tầng ${book.prereq.level}` : ''}
                  </div>
                  <div style={{ fontSize: '0.74rem', marginBottom: '8px' }}>
                    {curLv === 0
                      ? `Lĩnh ngộ: ${formatXianxiaNumber(book.learnLinhThach)} LT${book.learnYeuQuyet > 0 ? ` + ${book.learnYeuQuyet} Yếu Quyết` : ''}`
                      : curLv >= book.maxLevel
                        ? 'Đã đạt cảnh giới viên mãn'
                        : `Đột phá tầng kế: ${formatXianxiaNumber(cpdCost)} Công Pháp Điểm`}
                  </div>
                  <button
                    type="button"
                    data-testid={`upgrade-inner-${book.id}`}
                    className="xianxia-btn xianxia-btn-jade"
                    disabled={curLv >= book.maxLevel}
                    onClick={() => gameStore.learnOrUpgradeInnerSkill(book.id)}
                    style={{ width: '100%', fontSize: '0.78rem' }}
                  >
                    {curLv === 0 ? 'Lĩnh Ngộ' : curLv >= book.maxLevel ? 'Viên Mãn' : 'Đột Phá Tầng'}
                  </button>
                </InkCard>
              );
            })}
          </div>
        </div>
      )}

      {subTab === 'baggage' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }} data-testid="baggage-panel">
          <div className="subtab-strip">
            {(
              [
                ['all', 'Tất Cả'],
                ['equip', 'Trang Bị'],
                ['pill', 'Đan Dược'],
                ['material', 'Linh Thảo & Nguyên Liệu'],
                ['other', 'Khác'],
              ] as const
            ).map(([fid, label]) => (
              <button
                key={fid}
                type="button"
                className={`subtab-btn${bagFilter === fid ? ' active' : ''}`}
                onClick={() => setBagFilter(fid)}
              >
                {label}
              </button>
            ))}
          </div>

          {state.inventory.filter((it) => matchesFilter(it.category, bagFilter)).length === 0 ? (
            <InkCard title="Túi Bí Cảnh">
              <div style={{ fontSize: '0.82rem', color: '#bababa' }}>Túi hiện chưa có vật phẩm thuộc nhóm này.</div>
            </InkCard>
          ) : (
            <div className="xianxia-grid-2">
              {state.inventory
                .filter((it) => matchesFilter(it.category, bagFilter))
                .map((item) => {
                  const canUse = item.category === 'pill' || item.itemId === 68507;
                  const canEquip = item.category === 'equip';

                  return (
                    <InkCard
                      key={item.uid}
                      title={<span style={{ color: QUALITY_COLORS[item.quality] }}>{item.name}</span>}
                      extra={<QualityBadge quality={item.quality} label={`×${item.quantity}`} />}
                    >
                      <div style={{ display: 'flex', gap: '10px', alignItems: 'center', marginBottom: '8px' }}>
                        <ItemIconSvg
                          itemId={item.itemId}
                          category={item.category}
                          quality={item.quality}
                          slotType={item.slotType}
                          size={44}
                        />
                        <div style={{ fontSize: '0.75rem', color: '#e2d4b0', flex: 1 }}>
                          {item.category === 'equip'
                            ? summarizeEquipStats(item) || 'Trang bị tu chân'
                            : `Mã vật phẩm #${item.itemId}`}
                        </div>
                      </div>

                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                        {canUse && (
                          <button
                            type="button"
                            data-testid={`use-item-${item.itemId}`}
                            className="xianxia-btn xianxia-btn-jade"
                            onClick={() => gameStore.useInventoryItem(item.uid)}
                            style={{ fontSize: '0.75rem', padding: '5px 10px' }}
                          >
                            Sử dụng
                          </button>
                        )}
                        {canEquip && (
                          <button
                            type="button"
                            data-testid={`equip-item-${item.itemId}`}
                            className="xianxia-btn"
                            onClick={() => gameStore.equipInventoryItem(item.uid)}
                            style={{ fontSize: '0.75rem', padding: '5px 10px' }}
                          >
                            Trang Bị
                          </button>
                        )}
                        <button
                          type="button"
                          data-testid={`sell-item-${item.itemId}`}
                          className="xianxia-btn xianxia-btn-ink"
                          onClick={() => gameStore.sellInventoryItem(item.uid, 1)}
                          style={{ fontSize: '0.75rem', padding: '5px 10px' }}
                        >
                          Bán
                        </button>
                        {item.category === 'equip' && (
                          <button
                            type="button"
                            data-testid={`dismantle-item-${item.itemId}`}
                            className="xianxia-btn xianxia-btn-crimson"
                            onClick={() => gameStore.dismantleInventoryItem(item.uid)}
                            style={{ fontSize: '0.75rem', padding: '5px 10px' }}
                          >
                            Luyện Hóa
                          </button>
                        )}
                      </div>
                    </InkCard>
                  );
                })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
