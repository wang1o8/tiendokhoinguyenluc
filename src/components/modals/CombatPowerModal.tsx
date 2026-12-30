import type { DerivedStats } from '../../types/game';
import { Modal, formatXianxiaNumber } from '../common/UiPrimitives';

export interface CombatPowerModalProps {
  open: boolean;
  onClose: () => void;
  derived: DerivedStats;
}

export function CombatPowerModal({ open, onClose, derived }: CombatPowerModalProps) {
  const { power_breakdown: pb } = derived;
  const sourceRows = [
    { label: 'Cảnh Giới Tu Vi', value: pb.bySource.realm, color: '#ebc046' },
    { label: 'Trang Bị & Pháp Bảo', value: pb.bySource.equipment, color: '#64b0dc' },
    { label: 'Công Pháp Tâm Pháp', value: pb.bySource.innerSkill, color: '#81c156' },
    { label: 'Linh Thú Đồng Hành', value: pb.bySource.pet, color: '#b86efb' },
    { label: 'Cổ Bảo Thượng Cổ', value: pb.bySource.relic, color: '#e879f9' },
    { label: 'Bí Dược & Đan Khí', value: pb.bySource.arcanum, color: '#f97316' },
  ];

  return (
    <Modal open={open} title="Chi Tiết Chiến Lực" onClose={onClose} closeLabel="Đóng" maxWidth={520}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }} data-testid="combat-power-modal">
        <div
          style={{
            padding: '12px',
            borderRadius: '10px',
            background: 'rgba(16, 23, 30, 0.86)',
            border: '1.5px solid #ebc046',
            textAlign: 'center',
          }}
        >
          <div style={{ fontSize: '0.8rem', color: '#e2d4b0' }}>Tổng Chiến Lực</div>
          <div style={{ fontSize: '1.65rem', fontWeight: 700, color: '#ebc046' }} data-testid="combat-power-total">
            {formatXianxiaNumber(pb.totalCapacity)}
          </div>
          <div style={{ fontSize: '0.75rem', color: '#bababa' }}>
            ({pb.totalCapacity.toLocaleString('vi-VN')})
          </div>
        </div>

        <div
          style={{
            padding: '10px 12px',
            borderRadius: '10px',
            background: 'rgba(20, 28, 36, 0.85)',
            border: '1px solid rgba(214, 166, 79, 0.35)',
          }}
        >
          <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#ebc046', marginBottom: '8px' }}>
            Phân Tích 3 Tầng Công Thức
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '0.82rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
              <span>1. Thuộc Tính Cơ Bản (baseCapacity)</span>
              <strong style={{ color: '#efe5cc' }}>{pb.baseCapacity.toLocaleString('vi-VN')}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
              <span>2. Hiệu Chỉnh Cảnh Giới (levelFixCapacity)</span>
              <strong style={{ color: '#8fd3be' }}>{pb.levelFixCapacity.toLocaleString('vi-VN')}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
              <span>3. Khuếch Đại Đặc Biệt (percentCapacity)</span>
              <strong style={{ color: '#b86efb' }}>{pb.percentCapacity.toLocaleString('vi-VN')}</strong>
            </div>
          </div>
        </div>

        <div
          style={{
            padding: '10px 12px',
            borderRadius: '10px',
            background: 'rgba(20, 28, 36, 0.85)',
            border: '1px solid rgba(214, 166, 79, 0.35)',
          }}
        >
          <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#ebc046', marginBottom: '8px' }}>
            Đóng Góp Theo Hệ Thống
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '0.8rem' }}>
            {sourceRows.map((row) => (
              <div key={row.label} style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
                <span style={{ color: row.color }}>{row.label}</span>
                <strong>{formatXianxiaNumber(row.value)}</strong>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Modal>
  );
}
