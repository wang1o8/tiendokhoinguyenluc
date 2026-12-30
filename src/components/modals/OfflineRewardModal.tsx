import type { OfflineRewardSummary } from '../../types/game';
import { Modal, QualityBadge, formatXianxiaNumber } from '../common/UiPrimitives';

export interface OfflineRewardModalProps {
  summary: OfflineRewardSummary | null;
  onClaimOrbs: (count: number) => void;
}

function formatDuration(sec: number): string {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  if (h > 0) return `${h} giờ ${m} phút`;
  if (m > 0) return `${m} phút ${s} giây`;
  return `${s} giây`;
}

export function OfflineRewardModal({ summary, onClaimOrbs }: OfflineRewardModalProps) {
  if (!summary) return null;

  const remaining = Math.max(0, summary.orbsCount - summary.claimedOrbs);
  const visibleOrbs = Math.min(remaining, 12);

  return (
    <Modal open={true} title="Thu Hoạch Treo Máy · Ngoại Tuyến" maxWidth={540}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }} data-testid="offline-reward-modal">
        <div
          style={{
            padding: '10px 12px',
            borderRadius: '8px',
            background: 'rgba(16, 23, 30, 0.8)',
            border: '1px solid rgba(214, 166, 79, 0.4)',
            fontSize: '0.84rem',
          }}
        >
          <div>
            Thời gian bế quan: <strong style={{ color: '#ebc046' }}>{formatDuration(summary.dtSec)}</strong>
          </div>
          <div style={{ marginTop: '4px', color: '#e2d4b0', fontSize: '0.78rem' }}>
            Linh khí cầu ngưng tụ: <strong>{remaining}</strong> / {summary.orbsCount} cầu ({summary.templeCycles} lượt Bí Cảnh)
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '8px', fontSize: '0.82rem' }}>
          <div className="ink-card" style={{ padding: '8px 10px' }}>
            <div style={{ color: '#e2d4b0', fontSize: '0.74rem' }}>Tu Vi Luyện Thể</div>
            <strong style={{ color: '#ebc046' }}>+{formatXianxiaNumber(summary.tiExp)}</strong>
          </div>
          <div className="ink-card" style={{ padding: '8px 10px' }}>
            <div style={{ color: '#e2d4b0', fontSize: '0.74rem' }}>Tu Vi Tu Pháp</div>
            <strong style={{ color: '#8fd3be' }}>+{formatXianxiaNumber(summary.faExp)}</strong>
          </div>
          <div className="ink-card" style={{ padding: '8px 10px' }}>
            <div style={{ color: '#e2d4b0', fontSize: '0.74rem' }}>Linh Thạch</div>
            <strong style={{ color: '#64b0dc' }}>+{formatXianxiaNumber(summary.linhThach)}</strong>
          </div>
          <div className="ink-card" style={{ padding: '8px 10px' }}>
            <div style={{ color: '#e2d4b0', fontSize: '0.74rem' }}>Đạo Niên</div>
            <strong style={{ color: '#81c156' }}>+{summary.daoNienGained} năm</strong>
          </div>
        </div>

        {summary.drops.length > 0 && (
          <div
            style={{
              padding: '8px 10px',
              borderRadius: '8px',
              background: 'rgba(16, 23, 30, 0.72)',
              border: '1px solid rgba(214, 166, 79, 0.3)',
            }}
          >
            <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#ebc046', marginBottom: '6px' }}>
              Chiến Lợi Phẩm Bí Cảnh (nhận khi thu hết cầu)
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              {summary.drops.map((d) => (
                <span
                  key={d.itemId}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    padding: '3px 8px',
                    borderRadius: '6px',
                    background: 'rgba(29, 41, 54, 0.9)',
                    border: '1px solid rgba(214, 166, 79, 0.25)',
                    fontSize: '0.76rem',
                  }}
                >
                  <QualityBadge quality={d.quality} label={d.name} />
                  <span>×{d.quantity}</span>
                </span>
              ))}
            </div>
          </div>
        )}

        <div>
          <div style={{ fontSize: '0.78rem', color: '#e2d4b0', marginBottom: '6px' }}>
            Chạm vào Linh Khí Cầu để hấp thu từng phần ({remaining} cầu còn lại):
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', justifyContent: 'center', padding: '6px 0' }}>
            {Array.from({ length: visibleOrbs }, (_, i) => (
              <button
                key={i}
                type="button"
                className="qi-orb"
                data-testid={`offline-orb-${i}`}
                onClick={() => onClaimOrbs(1)}
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '999px',
                  border: '1.5px solid #ebc046',
                  background: 'radial-gradient(circle at 35% 35%, #f7e6b5, #4f9e85 70%, #141c24)',
                  color: '#141c24',
                  fontWeight: 700,
                  fontSize: '0.72rem',
                  cursor: 'pointer',
                  animationDelay: `${i * 0.15}s`,
                }}
                aria-label={`Thu thập linh khí cầu ${i + 1}`}
              >
                Khí
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          data-testid="claim-all-offline-btn"
          className="xianxia-btn"
          onClick={() => onClaimOrbs(Math.max(1, remaining))}
          style={{ width: '100%', padding: '10px', fontSize: '0.92rem' }}
        >
          Thu Hoạch Toàn Bộ ({remaining} Cầu)
        </button>
      </div>
    </Modal>
  );
}
