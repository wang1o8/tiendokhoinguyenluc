import { soundEngine } from '../../audio/soundEngine';
import type { MainTabId } from '../../types/game';

export interface BottomDockProps {
  activeTab: MainTabId;
  onSelectTab: (tab: MainTabId) => void;
}

const DOCK_TABS: Array<{ id: MainTabId; label: string; glyph: string }> = [
  { id: 'dong_phu', label: 'Động Phủ', glyph: '⛰' },
  { id: 'nhan_vat', label: 'Nhân Vật', glyph: '☯' },
  { id: 'bi_canh', label: 'Bí Cảnh', glyph: '⚔' },
  { id: 'lich_luyen', label: 'Lịch Luyện', glyph: '⛩' },
  { id: 'tong_mon', label: 'Tông Môn & Khu Chợ', glyph: '⚑' },
  { id: 'nhan_sinh', label: 'Nhân Sinh', glyph: '☸' },
];

export function BottomDock({ activeTab, onSelectTab }: BottomDockProps) {
  return (
    <nav className="bottom-dock" aria-label="Điều hướng chính" data-testid="bottom-dock">
      {DOCK_TABS.map((tab) => {
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            data-testid={`dock-${tab.id}`}
            aria-label={tab.label}
            aria-current={isActive ? 'page' : undefined}
            className={`dock-tab${isActive ? ' active' : ''}`}
            onClick={() => {
              soundEngine.unlock();
              onSelectTab(tab.id);
            }}
          >
            <span aria-hidden="true" style={{ fontSize: '1.05rem', lineHeight: 1 }}>
              {tab.glyph}
            </span>
            <span>{tab.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
