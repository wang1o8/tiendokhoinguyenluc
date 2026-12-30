import { useState } from 'react';
import { soundEngine } from '../../audio/soundEngine';
import type { CultivationPath, Gender } from '../../types/game';
import { Modal } from '../common/UiPrimitives';
import { CultivatorPortrait } from '../svg/XianxiaArt';

export interface CreateDaoModalProps {
  open: boolean;
  onConfirm: (daoName: string, gender: Gender, primaryPath: CultivationPath) => void;
}

export function CreateDaoModal({ open, onConfirm }: CreateDaoModalProps) {
  const [daoName, setDaoName] = useState('Thanh Vân Đạo Hữu');
  const [gender, setGender] = useState<Gender>('male');
  const [primaryPath, setPrimaryPath] = useState<CultivationPath>('ti');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    soundEngine.unlock();
    onConfirm(daoName.trim() || 'Thanh Vân Đạo Hữu', gender, primaryPath);
  };

  return (
    <Modal open={open} title="Khai Mở Tiên Lộ — Nhất Niệm Tiêu Dao" maxWidth={540}>
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '14px',
            padding: '10px',
            borderRadius: '10px',
            background: 'rgba(16, 23, 30, 0.72)',
            border: '1px solid rgba(214, 166, 79, 0.35)',
          }}
        >
          <CultivatorPortrait gender={gender} path={primaryPath} pose="meditating" level={1} size={96} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: '0.88rem', color: '#ebc046', fontWeight: 700, marginBottom: '4px' }}>
              Nhất Niệm Thành Tiên · Phàm Trần Khởi Bước
            </div>
            <p style={{ margin: 0, fontSize: '0.78rem', color: '#e2d4b0', lineHeight: 1.45 }}>
              Chọn Đạo Danh, tướng mạo và con đường tu đạo ban đầu. Đạt cấp 15 sẽ khai mở Thể Pháp Song Tu.
            </p>
          </div>
        </div>

        <div>
          <label
            htmlFor="dao-name-input"
            style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#ebc046', marginBottom: '4px' }}
          >
            Đạo Danh
          </label>
          <input
            id="dao-name-input"
            data-testid="dao-name-input"
            type="text"
            maxLength={24}
            value={daoName}
            onChange={(e) => setDaoName(e.target.value)}
            placeholder="Nhập Đạo Danh..."
            style={{
              width: '100%',
              padding: '8px 10px',
              borderRadius: '8px',
              border: '1.5px solid #d6a64f',
              background: '#10171e',
              color: '#efe5cc',
              fontFamily: 'inherit',
              fontSize: '0.92rem',
            }}
          />
        </div>

        <div>
          <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#ebc046', marginBottom: '6px' }}>
            Tướng Mạo
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '8px' }}>
            <button
              type="button"
              data-testid="gender-male-btn"
              className={`xianxia-btn ${gender === 'male' ? '' : 'xianxia-btn-ink'}`}
              onClick={() => {
                soundEngine.unlock();
                soundEngine.playSfx('UI_Click_clk');
                setGender('male');
              }}
            >
              Nam Tu Sĩ
            </button>
            <button
              type="button"
              data-testid="gender-female-btn"
              className={`xianxia-btn ${gender === 'female' ? '' : 'xianxia-btn-ink'}`}
              onClick={() => {
                soundEngine.unlock();
                soundEngine.playSfx('UI_Click_clk');
                setGender('female');
              }}
            >
              Nữ Tu Sĩ
            </button>
          </div>
        </div>

        <div>
          <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#ebc046', marginBottom: '6px' }}>
            Con Đường Tu Luyện
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '8px' }}>
            <button
              type="button"
              data-testid="path-ti-btn"
              onClick={() => {
                soundEngine.unlock();
                soundEngine.playSfx('UI_Click_clk');
                setPrimaryPath('ti');
              }}
              style={{
                textAlign: 'left',
                padding: '10px',
                borderRadius: '8px',
                border: primaryPath === 'ti' ? '2px solid #ebc046' : '1px solid rgba(214, 166, 79, 0.35)',
                background: primaryPath === 'ti' ? 'rgba(214, 166, 79, 0.16)' : 'rgba(16, 23, 30, 0.78)',
                color: '#efe5cc',
                fontFamily: 'inherit',
                cursor: 'pointer',
              }}
            >
              <div style={{ fontWeight: 700, color: '#ebc046', fontSize: '0.88rem' }}>Thể Tu (Luyện Thể)</div>
              <div style={{ fontSize: '0.74rem', color: '#e2d4b0', marginTop: '3px' }}>
                Tôi luyện nhục thân: Thông Mạch → Đoàn Cốt → Luyện Phủ → Niết Bàn. Khí Huyết &amp; Vật Công hùng hậu.
              </div>
            </button>

            <button
              type="button"
              data-testid="path-fa-btn"
              onClick={() => {
                soundEngine.unlock();
                soundEngine.playSfx('UI_Click_clk');
                setPrimaryPath('fa');
              }}
              style={{
                textAlign: 'left',
                padding: '10px',
                borderRadius: '8px',
                border: primaryPath === 'fa' ? '2px solid #4f9e85' : '1px solid rgba(79, 158, 133, 0.35)',
                background: primaryPath === 'fa' ? 'rgba(79, 158, 133, 0.18)' : 'rgba(16, 23, 30, 0.78)',
                color: '#efe5cc',
                fontFamily: 'inherit',
                cursor: 'pointer',
              }}
            >
              <div style={{ fontWeight: 700, color: '#8fd3be', fontSize: '0.88rem' }}>Pháp Tu (Tu Pháp)</div>
              <div style={{ fontSize: '0.74rem', color: '#e2d4b0', marginTop: '3px' }}>
                Ngưng tụ linh khí: Thông Khí → Trúc Cơ → Kết Đan → Độ Kiếp. Chân Nguyên &amp; Pháp Công uy mãnh.
              </div>
            </button>
          </div>
        </div>

        <button
          type="submit"
          data-testid="create-dao-confirm"
          className="xianxia-btn"
          style={{ width: '100%', padding: '10px', fontSize: '0.96rem', marginTop: '4px' }}
        >
          Bước Vào Tiên Lộ
        </button>
      </form>
    </Modal>
  );
}
