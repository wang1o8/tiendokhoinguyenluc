import { useState } from 'react';
import { TEMPLE_STAGES, getItemInfo } from '../../data/items';
import { QUALITY_COLORS } from '../../data/palette';
import { getActiveSkillDef } from '../../data/skills';
import { countInventoryItem } from '../../engine/crafting';
import { gameStore } from '../../engine/useGameStore';
import type { GameEvent } from '../../types/events';
import type { DerivedStats, GameState } from '../../types/game';
import { CombatStageCanvas } from '../canvas/CombatStageCanvas';
import { InkCard, QualityBadge, formatXianxiaNumber } from '../common/UiPrimitives';

export interface BiCanhTabProps {
  state: GameState;
  derived: DerivedStats;
  events: GameEvent[];
}

export function BiCanhTab({ state, events }: BiCanhTabProps) {
  const [drawerOpen, setDrawerOpen] = useState(true);
  const nowMs = gameStore.nowMs();

  const currentStage =
    TEMPLE_STAGES.find((s) => s.id === state.combat.stageId) ?? TEMPLE_STAGES[0];
  const maxLv = Math.max(state.cultivation.ti.level, state.cultivation.fa.level);

  const healPillCount = countInventoryItem(state.inventory, 63801);
  const drugRemSec = Math.max(0, Math.ceil((state.combat.drugReadyAt - nowMs) / 1000));
  const manualOpWait = nowMs < state.combat.manualOpReadyAt;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }} data-testid="bi-canh-tab">
      <InkCard
        title={`Bí Cảnh: ${currentStage.name}`}
        extra={
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
            <button
              type="button"
              data-testid="toggle-auto-skill-btn"
              className={`xianxia-btn ${state.combat.autoSkill ? 'xianxia-btn-jade' : 'xianxia-btn-ink'}`}
              onClick={() => gameStore.setCombatAutoSkill(!state.combat.autoSkill)}
              style={{ padding: '4px 9px', fontSize: '0.75rem' }}
            >
              {state.combat.autoSkill ? 'Tự Động: Bật' : 'Tự Động: Tắt'}
            </button>
            <button
              type="button"
              data-testid="toggle-boss-btn"
              className={`xianxia-btn ${state.combat.inBossFight ? 'xianxia-btn-crimson' : ''}`}
              onClick={() => gameStore.toggleBossFight(!state.combat.inBossFight)}
              style={{ padding: '4px 9px', fontSize: '0.75rem' }}
            >
              {state.combat.inBossFight ? 'Đánh Quái Thường' : 'Khiêu Chiến Thủ Lĩnh'}
            </button>
          </div>
        }
      >
        <div
          style={{
            width: '100%',
            overflow: 'hidden',
            borderRadius: '8px',
            border: '1px solid rgba(214, 166, 79, 0.5)',
          }}
        >
          <CombatStageCanvas
            mode="combat"
            path={state.cultivation.primaryPath}
            gender={state.gender}
            playerLevel={maxLv}
            combat={state.combat}
            activePetId={state.pets.activePetId}
            events={events}
            width={640}
            height={265}
            className="bi-canh-canvas"
          />
        </div>

        {/* 6-slot Thần Thông Manual Cast Bar + Quick Heal Pill */}
        <div style={{ marginTop: '10px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '6px' }}>
            {state.skills.equippedLoadout.map((sid, idx) => {
              const sdef = sid ? getActiveSkillDef(sid) : null;
              const cdRem = sdef
                ? Math.max(0, Math.ceil(((state.combat.skillCooldowns[sdef.id] ?? 0) - nowMs) / 1000))
                : 0;
              const disabled =
                !sdef || cdRem > 0 || manualOpWait || state.combat.playerMp < sdef.mpCost;

              return (
                <button
                  key={idx}
                  type="button"
                  data-testid={`cast-skill-slot-${idx}`}
                  disabled={disabled}
                  onClick={() => sdef && gameStore.castManualSkill(sdef.id)}
                  className="xianxia-btn xianxia-btn-ink"
                  style={{
                    padding: '6px 4px',
                    fontSize: '0.73rem',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '2px',
                  }}
                >
                  <span style={{ color: sdef ? '#ebc046' : '#6b7280', fontWeight: 700 }}>
                    {sdef ? sdef.name : `Ô #${idx + 1} Trống`}
                  </span>
                  {sdef && (
                    <span style={{ fontSize: '0.67rem', color: cdRem > 0 ? '#f87171' : '#8fd3be' }}>
                      {cdRem > 0 ? `Hồi ${cdRem}s` : `${sdef.mpCost} MP`}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
            <button
              type="button"
              data-testid="use-combat-pill-btn"
              className="xianxia-btn xianxia-btn-jade"
              disabled={healPillCount <= 0 || drugRemSec > 0}
              onClick={() => gameStore.useCombatPill()}
              style={{ fontSize: '0.78rem' }}
            >
              {drugRemSec > 0
                ? `Hồi Linh Đan (CD ${drugRemSec}s)`
                : `Dùng Hồi Linh Đan (Túi: ${healPillCount})`}
            </button>

            <div style={{ fontSize: '0.78rem', color: '#e2d4b0' }}>
              Tiêu diệt: <strong>{state.combat.killCount}</strong> · Thu Linh Thạch:{' '}
              <strong style={{ color: '#ebc046' }}>{formatXianxiaNumber(state.combat.linhThachEarned)}</strong>
            </div>
          </div>
        </div>
      </InkCard>

      <div className="xianxia-grid-2">
        <InkCard
          title="Danh Sách 16 Bí Cảnh"
          extra={
            <button
              type="button"
              className="xianxia-btn xianxia-btn-ink"
              onClick={() => setDrawerOpen((v) => !v)}
              style={{ padding: '3px 8px', fontSize: '0.72rem' }}
            >
              {drawerOpen ? 'Thu Gọn' : 'Mở Rộng'}
            </button>
          }
        >
          {drawerOpen && (
            <div
              style={{
                maxHeight: '290px',
                overflowY: 'auto',
                display: 'flex',
                flexDirection: 'column',
                gap: '6px',
              }}
              data-testid="temple-stage-list"
            >
              {TEMPLE_STAGES.map((stage) => {
                const unlocked =
                  maxLv >= stage.reqLevel || state.world.unlockedStageIds.includes(stage.id);
                const active = state.combat.stageId === stage.id && state.combat.mode === 'temple';
                const cleared = state.world.clearedStageIds.includes(stage.id);

                return (
                  <div
                    key={stage.id}
                    style={{
                      padding: '8px',
                      borderRadius: '8px',
                      background: active ? 'rgba(214, 166, 79, 0.14)' : 'rgba(16, 23, 30, 0.72)',
                      border: active ? '1.5px solid #ebc046' : '1px solid rgba(214, 166, 79, 0.24)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '8px',
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#efe5cc' }}>
                        {stage.name} {cleared ? '✓' : ''}
                      </div>
                      <div style={{ fontSize: '0.71rem', color: '#e2d4b0' }}>
                        Yêu cầu Cấp {stage.reqLevel} · Chiến Lực đề cử {formatXianxiaNumber(stage.recPower)}
                      </div>
                      <div style={{ fontSize: '0.69rem', color: '#8fd3be' }}>
                        Rơi: {stage.drops.map((id) => getItemInfo(id).name).join(', ')}
                      </div>
                    </div>
                    <button
                      type="button"
                      data-testid={`enter-stage-${stage.id}`}
                      className={`xianxia-btn ${active ? 'xianxia-btn-jade' : ''}`}
                      disabled={!unlocked}
                      onClick={() => gameStore.enterTempleStage(stage.id)}
                      style={{ fontSize: '0.74rem', padding: '5px 9px', whiteSpace: 'nowrap' }}
                    >
                      {active ? 'Đang Ở Đây' : unlocked ? 'Tiến Vào' : `Cấp ${stage.reqLevel}`}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </InkCard>

        <InkCard title="Nhật Ký Chiến Đấu & Chiến Lợi Phẩm">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px', marginBottom: '8px' }}>
            {Object.entries(state.combat.dropsEarned).map(([idStr, qty]) => {
              const info = getItemInfo(Number(idStr));
              return (
                <span
                  key={idStr}
                  style={{
                    fontSize: '0.72rem',
                    padding: '2px 7px',
                    borderRadius: '6px',
                    background: 'rgba(16, 23, 30, 0.8)',
                    border: `1px solid ${QUALITY_COLORS[info.quality]}`,
                  }}
                >
                  <QualityBadge quality={info.quality} label={info.name} /> ×{qty}
                </span>
              );
            })}
          </div>
          <div
            style={{
              maxHeight: '220px',
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: '4px',
              fontSize: '0.75rem',
              color: '#e2d4b0',
            }}
            data-testid="combat-log-list"
          >
            {state.combat.combatLog.map((line, i) => (
              <div
                key={i}
                style={{
                  borderBottom: '1px dashed rgba(214, 166, 79, 0.16)',
                  paddingBottom: '3px',
                }}
              >
                {line}
              </div>
            ))}
          </div>
        </InkCard>
      </div>
    </div>
  );
}
