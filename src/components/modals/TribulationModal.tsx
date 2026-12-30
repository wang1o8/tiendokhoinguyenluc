import { useEffect, useRef } from 'react';
import { DUJIE_ATTACK_DELAY_MS } from '../../data/realms';
import type { GameEvent } from '../../types/events';
import type { CombatSnapshot, Gender, TribulationState } from '../../types/game';
import { CombatStageCanvas } from '../canvas/CombatStageCanvas';
import { Modal, formatXianxiaNumber } from '../common/UiPrimitives';

export interface TribulationModalProps {
  tribulation: TribulationState | null;
  combat: CombatSnapshot;
  gender: Gender;
  events: GameEvent[];
  onStepStrike: () => void;
  onResolveAll: () => void;
  onDismiss: () => void;
}

export function TribulationModal({
  tribulation,
  combat,
  gender,
  events,
  onStepStrike,
  onResolveAll,
  onDismiss,
}: TribulationModalProps) {
  const onStepRef = useRef(onStepStrike);
  onStepRef.current = onStepStrike;

  useEffect(() => {
    if (!tribulation || !tribulation.active || tribulation.status !== 'striking') return;
    const delay = DUJIE_ATTACK_DELAY_MS[tribulation.currentStrike] ?? 600;
    const timer = window.setTimeout(() => {
      onStepRef.current();
    }, delay);
    return () => window.clearTimeout(timer);
  }, [tribulation?.active, tribulation?.status, tribulation?.currentStrike]);

  if (!tribulation) return null;

  const isPhiThang = tribulation.fromLevel >= 35;
  const title = isPhiThang
    ? 'Cửu Trùng Thiên Kiếp — Phi Thăng Linh Giới'
    : `Độ Kiếp Đột Phá Cấp ${tribulation.toLevel} (9 Đạo Thiên Lôi)`;

  const hpPct =
    combat.playerMaxHp > 0 ? Math.max(0, Math.min(100, (combat.playerHp / combat.playerMaxHp) * 100)) : 0;
  const mpPct =
    combat.playerMaxMp > 0 ? Math.max(0, Math.min(100, (combat.playerMp / combat.playerMaxMp) * 100)) : 0;

  return (
    <Modal open={true} title={title} maxWidth={600}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }} data-testid="tribulation-modal">
        <div style={{ width: '100%', overflow: 'hidden', borderRadius: '8px', border: '1px solid #d6a64f' }}>
          <CombatStageCanvas
            mode="tribulation"
            path={tribulation.path}
            gender={gender}
            playerLevel={tribulation.fromLevel}
            combat={combat}
            tribulation={tribulation}
            events={events}
            width={560}
            height={220}
            className="tribulation-canvas"
          />
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.84rem' }}>
          <span>
            Tiến độ Lôi Kiếp:{' '}
            <strong style={{ color: '#ebc046' }} data-testid="tribulation-strike-progress">
              {tribulation.currentStrike} / {tribulation.totalStrikes}
            </strong>
          </span>
          <span style={{ color: '#e2d4b0' }}>
            Sát thương cơ bản: <strong>{formatXianxiaNumber(tribulation.baseDamage)}</strong>
          </span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '8px' }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', marginBottom: '3px' }}>
              <span>Khí Huyết</span>
              <span>
                {formatXianxiaNumber(combat.playerHp)} / {formatXianxiaNumber(combat.playerMaxHp)}
              </span>
            </div>
            <div className="qi-bar-track">
              <div className="qi-bar-fill" style={{ width: `${hpPct}%`, background: '#c5423e' }} />
            </div>
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', marginBottom: '3px' }}>
              <span>Chân Nguyên Hộ Thuẫn (0.5x)</span>
              <span>
                {formatXianxiaNumber(combat.playerMp)} / {formatXianxiaNumber(combat.playerMaxMp)}
              </span>
            </div>
            <div className="qi-bar-track">
              <div className="qi-bar-fill" style={{ width: `${mpPct}%`, background: '#4f9e85' }} />
            </div>
          </div>
        </div>

        <div
          style={{
            maxHeight: '140px',
            overflowY: 'auto',
            borderRadius: '8px',
            background: 'rgba(16, 23, 30, 0.8)',
            border: '1px solid rgba(214, 166, 79, 0.3)',
            padding: '8px',
            fontSize: '0.76rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '4px',
          }}
        >
          {tribulation.strikes.length === 0 && (
            <div style={{ color: '#bababa' }}>Thiên lôi đang tụ hội trên đỉnh đầu...</div>
          )}
          {tribulation.strikes.map((s) => (
            <div
              key={s.strikeIndex}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                gap: '6px',
                borderBottom: '1px dashed rgba(214, 166, 79, 0.16)',
                paddingBottom: '2px',
              }}
            >
              <span style={{ color: '#ebc046' }}>
                Đạo #{s.strikeIndex} (×{s.multiplier})
              </span>
              <span>
                Tổng {formatXianxiaNumber(s.rawDamage)} · Khiên -{formatXianxiaNumber(s.shieldAbsorbed)} · Máu -
                {formatXianxiaNumber(s.hpDamage)}
              </span>
            </div>
          ))}
        </div>

        {tribulation.status === 'striking' ? (
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              type="button"
              data-testid="tribulation-step-btn"
              className="xianxia-btn xianxia-btn-jade"
              onClick={onStepStrike}
              style={{ flex: 1 }}
            >
              Đón Đạo Thiên Lôi Kế
            </button>
            <button
              type="button"
              data-testid="tribulation-resolve-btn"
              className="xianxia-btn"
              onClick={onResolveAll}
              style={{ flex: 1 }}
            >
              Vượt Kiếp Nhanh
            </button>
          </div>
        ) : (
          <div
            style={{
              padding: '10px',
              borderRadius: '8px',
              textAlign: 'center',
              border: `1.5px solid ${tribulation.status === 'passed' ? '#81c156' : '#c5423e'}`,
              background:
                tribulation.status === 'passed' ? 'rgba(129, 193, 86, 0.14)' : 'rgba(197, 66, 62, 0.14)',
            }}
          >
            <div
              style={{
                fontWeight: 700,
                fontSize: '0.96rem',
                color: tribulation.status === 'passed' ? '#81c156' : '#f87171',
                marginBottom: '8px',
              }}
              data-testid="tribulation-outcome"
            >
              {tribulation.status === 'passed'
                ? isPhiThang
                  ? 'Phi Thăng Linh Giới Thành Công!'
                  : `Độ Kiếp Thành Công! Tiến nhập cấp ${tribulation.toLevel}!`
                : 'Độ Kiếp Thất Bại! Tu vi tổn thất, hãy cường hóa Khí Huyết & Chân Nguyên.'}
            </div>
            <button
              type="button"
              data-testid="tribulation-dismiss-btn"
              className="xianxia-btn"
              onClick={onDismiss}
            >
              Xác Nhận
            </button>
          </div>
        )}
      </div>
    </Modal>
  );
}
