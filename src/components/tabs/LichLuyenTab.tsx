import { useState } from 'react';
import { getTowerFloorConfig } from '../../data/items';
import { QUALITY_COLORS } from '../../data/palette';
import { CALC_CONSTANTS } from '../../data/realms';
import {
  GUBAO_CATALOG,
  PETS_CATALOG,
  getActiveSkillDef,
  getGubaoDef,
} from '../../data/skills';
import { countInventoryItem } from '../../engine/crafting';
import { getTuTuongSuitCount } from '../../engine/formulas';
import { gameStore } from '../../engine/useGameStore';
import type { GameEvent } from '../../types/events';
import type { GameState, LichLuyenSubTab } from '../../types/game';
import { CombatStageCanvas } from '../canvas/CombatStageCanvas';
import { InkCard, QualityBadge, formatXianxiaNumber } from '../common/UiPrimitives';
import { PagodaSvg, PetIllustration, RelicIconSvg } from '../svg/XianxiaArt';

export interface LichLuyenTabProps {
  state: GameState;
  subTab: LichLuyenSubTab;
  events: GameEvent[];
  onSelectSubTab: (sub: LichLuyenSubTab) => void;
}

const SUB_TABS: Array<{ id: LichLuyenSubTab; label: string }> = [
  { id: 'tower', label: 'Trấn Yêu Tháp' },
  { id: 'pet', label: 'Linh Thú' },
  { id: 'gubao', label: 'Cổ Bảo' },
];

export function LichLuyenTab({ state, subTab, events, onSelectSubTab }: LichLuyenTabProps) {
  const [floorInput, setFloorInput] = useState<number>(Math.max(1, state.world.towerCurrentFloor));
  const [targetGubaoSlot, setTargetGubaoSlot] = useState<number>(0);

  const nowMs = gameStore.nowMs();
  const maxLv = Math.max(state.cultivation.ti.level, state.cultivation.fa.level);
  const clampedFloor = Math.max(1, Math.min(1500, floorInput));
  const floorCfg = getTowerFloorConfig(clampedFloor);
  const canChallengeFloor = clampedFloor <= state.world.towerHighestFloor + 1;

  const soulStones = countInventoryItem(state.inventory, 68504);
  const unlockedGubaoSlots = CALC_CONSTANTS.gubaoSlotUnlockLevels.filter((lv) => maxLv >= lv).length;
  const tuTuongCount = getTuTuongSuitCount(state);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }} data-testid="lich-luyen-tab">
      <div className="subtab-strip" role="tablist" aria-label="Phó bản Lịch Luyện">
        {SUB_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={subTab === t.id}
            data-testid={`lichluyen-sub-${t.id}`}
            className={`subtab-btn${subTab === t.id ? ' active' : ''}`}
            onClick={() => onSelectSubTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {subTab === 'tower' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }} data-testid="tower-panel">
          <div className="xianxia-grid-2">
            <InkCard
              title="Trấn Yêu Tháp (Tầng 1 – 1500)"
              extra={<span style={{ color: '#ebc046', fontSize: '0.8rem' }}>Cao nhất: Tầng {state.world.towerHighestFloor}</span>}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                <PagodaSvg floor={clampedFloor} size={96} />
                <div style={{ flex: 1, minWidth: '180px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <button
                      type="button"
                      className="xianxia-btn xianxia-btn-ink"
                      onClick={() => setFloorInput((f) => Math.max(1, f - 1))}
                      style={{ padding: '4px 9px' }}
                    >
                      −
                    </button>
                    <input
                      type="number"
                      min={1}
                      max={1500}
                      value={clampedFloor}
                      data-testid="tower-floor-input"
                      onChange={(e) => setFloorInput(Number(e.target.value) || 1)}
                      style={{
                        width: '84px',
                        padding: '5px 8px',
                        borderRadius: '6px',
                        border: '1px solid #d6a64f',
                        background: '#10171e',
                        color: '#efe5cc',
                        textAlign: 'center',
                        fontFamily: 'inherit',
                      }}
                    />
                    <button
                      type="button"
                      className="xianxia-btn xianxia-btn-ink"
                      onClick={() => setFloorInput((f) => Math.min(1500, f + 1))}
                      style={{ padding: '4px 9px' }}
                    >
                      +
                    </button>
                  </div>

                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      data-testid="tower-challenge-btn"
                      className="xianxia-btn xianxia-btn-crimson"
                      disabled={!canChallengeFloor}
                      onClick={() => gameStore.challengeTowerFloor(clampedFloor)}
                    >
                      Khiêu Chiến
                    </button>
                    <button
                      type="button"
                      data-testid="tower-sweep-btn"
                      className="xianxia-btn"
                      disabled={state.world.towerHighestFloor < 1 || state.world.towerSweptToday}
                      onClick={() => gameStore.sweepTower()}
                    >
                      {state.world.towerSweptToday ? 'Đã Quét Hôm Nay' : 'Quét'}
                    </button>
                  </div>
                </div>
              </div>
            </InkCard>

            <InkCard title={`Dự Báo Tầng ${floorCfg.floor}: ${floorCfg.bossName}`}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '6px', fontSize: '0.78rem' }}>
                <div>Cảnh giới Yêu Vương: <strong>Cấp {floorCfg.level}</strong></div>
                <div>Khí Huyết: <strong style={{ color: '#f87171' }}>{formatXianxiaNumber(floorCfg.hp)}</strong></div>
                <div>Công Kích: <strong style={{ color: '#ebc046' }}>{formatXianxiaNumber(floorCfg.atk)}</strong></div>
                <div>Phòng Ngự: <strong>{formatXianxiaNumber(floorCfg.def)}</strong></div>
              </div>
              <div style={{ marginTop: '10px', paddingTop: '8px', borderTop: '1px solid rgba(214, 166, 79, 0.25)', fontSize: '0.78rem' }}>
                Phần thưởng vượt tầng:{' '}
                <strong style={{ color: '#64b0dc' }}>+{formatXianxiaNumber(floorCfg.rewardLinhThach)} Linh Thạch</strong> ·{' '}
                <strong style={{ color: '#ebc046' }}>+{floorCfg.rewardCoDuyen} Cơ Duyên</strong> ·{' '}
                <strong style={{ color: '#81c156' }}>+{floorCfg.rewardCongPhapDiem} Công Pháp Điểm</strong>
              </div>
            </InkCard>
          </div>

          {state.combat.mode === 'tower' && (
            <InkCard title={`Chiến Trường Trấn Yêu Tháp — Tầng ${state.combat.towerFloor}`}>
              <div style={{ width: '100%', overflow: 'hidden', borderRadius: '8px', border: '1px solid #d6a64f' }}>
                <CombatStageCanvas
                  mode="combat"
                  path={state.cultivation.primaryPath}
                  gender={state.gender}
                  playerLevel={maxLv}
                  combat={state.combat}
                  activePetId={state.pets.activePetId}
                  events={events}
                  width={640}
                  height={230}
                />
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '8px' }}>
                {state.skills.equippedLoadout.map((sid, idx) => {
                  const sdef = sid ? getActiveSkillDef(sid) : null;
                  if (!sdef) return null;
                  const cdRem = Math.max(
                    0,
                    Math.ceil(((state.combat.skillCooldowns[sdef.id] ?? 0) - nowMs) / 1000),
                  );
                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={cdRem > 0 || state.combat.battleStatus !== 'fighting'}
                      className="xianxia-btn xianxia-btn-ink"
                      onClick={() => gameStore.castManualSkill(sdef.id)}
                      style={{ fontSize: '0.74rem', padding: '5px 8px' }}
                    >
                      {sdef.name} {cdRem > 0 ? `(${cdRem}s)` : ''}
                    </button>
                  );
                })}
              </div>
            </InkCard>
          )}
        </div>
      )}

      {subTab === 'pet' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }} data-testid="pet-panel">
          <InkCard title="Linh Thú Viên">
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '8px', fontSize: '0.82rem' }}>
              <span>
                Hồn Thú Thạch hiện có: <strong style={{ color: '#64b0dc' }}>{soulStones}</strong>
              </span>
              <span>
                Linh Thú xuất chiến:{' '}
                <strong style={{ color: '#ebc046' }}>
                  {state.pets.activePetId
                    ? PETS_CATALOG.find((p) => p.id === state.pets.activePetId)?.name
                    : 'Chưa xuất chiến'}
                </strong>
              </span>
            </div>
          </InkCard>

          <div className="xianxia-grid-2">
            {PETS_CATALOG.map((pet) => {
              const owned = state.pets.owned[pet.id];
              const isActive = state.pets.activePetId === pet.id;

              return (
                <InkCard
                  key={pet.id}
                  title={<span style={{ color: QUALITY_COLORS[pet.quality] }}>{pet.name}</span>}
                  extra={
                    <QualityBadge
                      quality={pet.quality}
                      label={owned ? `Lv.${owned.level} · ★${owned.star}` : `Cần ${pet.unlockStoneCost} Đá`}
                    />
                  }
                >
                  <div style={{ display: 'flex', gap: '10px', alignItems: 'center', marginBottom: '8px' }}>
                    <PetIllustration petId={pet.id} quality={pet.quality} size={76} />
                    <div style={{ flex: 1, fontSize: '0.75rem', color: '#e2d4b0' }}>
                      <div style={{ fontWeight: 700, color: '#8fd3be' }}>
                        {pet.role} · Tuyệt kỹ: {pet.skillName}
                      </div>
                      <div style={{ marginTop: '3px' }}>{pet.description}</div>
                    </div>
                  </div>

                  {!owned ? (
                    <button
                      type="button"
                      data-testid={`unlock-pet-${pet.id}`}
                      className="xianxia-btn"
                      disabled={soulStones < pet.unlockStoneCost}
                      onClick={() => gameStore.unlockPet(pet.id)}
                      style={{ width: '100%', fontSize: '0.78rem' }}
                    >
                      Chiêu Mộ ({pet.unlockStoneCost} Hồn Thú Thạch)
                    </button>
                  ) : (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                      <button
                        type="button"
                        data-testid={`feed-pet-stone-${pet.id}`}
                        className="xianxia-btn xianxia-btn-jade"
                        disabled={soulStones < 1}
                        onClick={() => gameStore.feedPet(pet.id, true)}
                        style={{ flex: 1, fontSize: '0.74rem' }}
                      >
                        Nuôi (Hồn Thú Thạch)
                      </button>
                      <button
                        type="button"
                        data-testid={`feed-pet-lt-${pet.id}`}
                        className="xianxia-btn xianxia-btn-ink"
                        onClick={() => gameStore.feedPet(pet.id, false)}
                        style={{ flex: 1, fontSize: '0.74rem' }}
                      >
                        Nuôi ({200 * owned.level} LT)
                      </button>
                      <button
                        type="button"
                        data-testid={`deploy-pet-${pet.id}`}
                        className={`xianxia-btn ${isActive ? 'xianxia-btn-crimson' : ''}`}
                        onClick={() => gameStore.setActivePet(isActive ? null : pet.id)}
                        style={{ width: '100%', fontSize: '0.76rem' }}
                      >
                        {isActive ? 'Thu Hồi' : 'Xuất Chiến'}
                      </button>
                    </div>
                  )}
                </InkCard>
              );
            })}
          </div>
        </div>
      )}

      {subTab === 'gubao' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }} data-testid="gubao-panel">
          <InkCard
            title="Cổ Bảo & Cộng Hưởng Tứ Tượng"
            extra={
              <span style={{ color: '#ebc046', fontSize: '0.8rem' }} data-testid="tutuong-synergy-badge">
                Bộ Tứ Tượng: {tuTuongCount}/4 món
              </span>
            }
          >
            <div style={{ fontSize: '0.76rem', color: '#e2d4b0', marginBottom: '8px' }}>
              Kích hoạt 2 món: <strong style={{ color: tuTuongCount >= 2 ? '#81c156' : '#bababa' }}>+8% Công &amp; Tốc độ Tu Luyện</strong> ·
              4 món: <strong style={{ color: tuTuongCount >= 4 ? '#ebc046' : '#bababa' }}>+18% Công/Tu Luyện &amp; +8% Toàn Thuộc Tính</strong>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '6px' }}>
              {state.relics.equipped.map((gid, idx) => {
                const reqLv = CALC_CONSTANTS.gubaoSlotUnlockLevels[idx];
                const unlocked = maxLv >= reqLv;
                const def = gid ? getGubaoDef(gid) : null;
                const selected = targetGubaoSlot === idx;
                return (
                  <button
                    key={idx}
                    type="button"
                    data-testid={`gubao-slot-${idx}`}
                    disabled={!unlocked}
                    onClick={() => setTargetGubaoSlot(idx)}
                    style={{
                      padding: '8px 6px',
                      borderRadius: '8px',
                      border: selected ? '2px solid #ebc046' : '1px solid rgba(214, 166, 79, 0.3)',
                      background: selected ? 'rgba(214, 166, 79, 0.14)' : 'rgba(16, 23, 30, 0.8)',
                      color: '#efe5cc',
                      fontFamily: 'inherit',
                      fontSize: '0.74rem',
                      textAlign: 'left',
                      cursor: unlocked ? 'pointer' : 'not-allowed',
                    }}
                  >
                    <div style={{ color: '#bababa', fontSize: '0.68rem' }}>
                      Ô Cổ Bảo #{idx + 1} ({unlocked ? 'Đã mở' : `Cấp ${reqLv}`})
                    </div>
                    <div style={{ fontWeight: 700, color: def ? '#ebc046' : '#6b7280' }}>
                      {def ? def.name : unlocked ? 'Trống' : 'Khóa'}
                    </div>
                  </button>
                );
              })}
            </div>
          </InkCard>

          <div className="xianxia-grid-2">
            {GUBAO_CATALOG.map((gb) => {
              const star = state.relics.owned[gb.id] ?? 0;
              const cost = star === 0 ? gb.acquireCostCoDuyen : gb.acquireCostCoDuyen * star;
              const isEquipped = state.relics.equipped.includes(gb.id);

              return (
                <InkCard
                  key={gb.id}
                  title={<span style={{ color: QUALITY_COLORS[gb.quality] }}>{gb.name}</span>}
                  extra={<QualityBadge quality={gb.quality} label={star > 0 ? `★${star}/5` : 'Chưa Có'} />}
                >
                  <div style={{ display: 'flex', gap: '10px', alignItems: 'center', marginBottom: '8px' }}>
                    <RelicIconSvg gubaoId={gb.id} quality={gb.quality} size={58} />
                    <div style={{ flex: 1, fontSize: '0.74rem', color: '#e2d4b0' }}>
                      {gb.suitName && (
                        <div style={{ color: '#ebc046', fontWeight: 700 }}>[{gb.suitName}]</div>
                      )}
                      <div>{gb.description}</div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button
                      type="button"
                      data-testid={`acquire-gubao-${gb.id}`}
                      className="xianxia-btn"
                      disabled={star >= 5 || state.currencies.coDuyen < cost}
                      onClick={() => gameStore.acquireGubao(gb.id)}
                      style={{ flex: 1, fontSize: '0.75rem' }}
                    >
                      {star === 0 ? `Thu Nhận (${cost} Cơ Duyên)` : star >= 5 ? 'Tối Đa' : `Tăng Sao (${cost} Cơ Duyên)`}
                    </button>
                    {star > 0 && unlockedGubaoSlots > 0 && (
                      <button
                        type="button"
                        data-testid={`equip-gubao-${gb.id}`}
                        className="xianxia-btn xianxia-btn-jade"
                        onClick={() => gameStore.equipGubao(gb.id, targetGubaoSlot)}
                        style={{ fontSize: '0.75rem' }}
                      >
                        {isEquipped ? 'Đổi Ô' : `Trang Bị Ô #${targetGubaoSlot + 1}`}
                      </button>
                    )}
                  </div>
                </InkCard>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
