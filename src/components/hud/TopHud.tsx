import { useState } from 'react';
import { soundEngine } from '../../audio/soundEngine';
import type { DerivedStats, GameState } from '../../types/game';
import { RealmBadge, formatXianxiaNumber } from '../common/UiPrimitives';
import { CultivatorPortrait } from '../svg/XianxiaArt';

export interface TopHudProps {
  state: GameState;
  derived: DerivedStats;
  onOpenCombatPower: () => void;
  onToggleMute: () => void;
  onSaveNow: () => void;
  onResetSave: () => void;
}

export function TopHud({
  state,
  derived,
  onOpenCombatPower,
  onToggleMute,
  onSaveNow,
  onResetSave,
}: TopHudProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  const primary = state.cultivation.primaryPath;
  const primaryState = state.cultivation[primary];
  const secondary = primary === 'ti' ? 'fa' : 'ti';
  const secondaryState = state.cultivation[secondary];

  return (
    <header className="top-hud" data-testid="top-hud">
      <div className="hud-identity">
        <CultivatorPortrait
          gender={state.gender}
          path={primary}
          pose="meditating"
          level={primaryState.level}
          size={46}
        />
        <div style={{ minWidth: 0 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px' }}>
            <strong style={{ fontSize: '0.96rem', color: '#efe5cc' }} data-testid="hud-dao-name">
              {state.daoName}
            </strong>
            <RealmBadge path={primary} level={primaryState.level} subLayer={primaryState.subLayer} />
            {state.cultivation.dualPathUnlocked && (
              <RealmBadge
                path={secondary}
                level={secondaryState.level}
                subLayer={secondaryState.subLayer}
              />
            )}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px', marginTop: '4px' }}>
            <button
              type="button"
              data-testid="combat-power-btn"
              onClick={onOpenCombatPower}
              className="xianxia-btn"
              style={{
                padding: '2px 9px',
                fontSize: '0.76rem',
                borderRadius: '999px',
              }}
              aria-label="Chiến Lực"
            >
              Chiến Lực: <span data-testid="hud-combat-power">{formatXianxiaNumber(derived.combat_capacity)}</span>
            </button>
            <span className="currency-pill" title="Đạo Niên">
              <span className="currency-label">Đạo Niên</span>
              <strong data-testid="hud-dao-nien">{state.cultivation.daoNien.toLocaleString('vi-VN')}</strong>
            </span>
          </div>
        </div>
      </div>

      <div className="hud-currencies">
        <span className="currency-pill" title="Linh Thạch">
          <span className="currency-label">Linh Thạch</span>
          <strong data-testid="hud-linh-thach">{formatXianxiaNumber(state.currencies.linhThach)}</strong>
        </span>
        <span className="currency-pill" title="Cơ Duyên">
          <span className="currency-label">Cơ Duyên</span>
          <strong data-testid="hud-co-duyen">{formatXianxiaNumber(state.currencies.coDuyen)}</strong>
        </span>
        <span className="currency-pill" title="Công Pháp Điểm">
          <span className="currency-label">Công Pháp Điểm</span>
          <strong data-testid="hud-cpd">{formatXianxiaNumber(state.currencies.congPhapDiem)}</strong>
        </span>

        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          <button
            type="button"
            data-testid="mute-toggle-btn"
            className="xianxia-btn xianxia-btn-ink"
            onClick={() => {
              soundEngine.unlock();
              onToggleMute();
            }}
            aria-label={state.settings.muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
            style={{ padding: '4px 8px', fontSize: '0.74rem' }}
          >
            {state.settings.muted ? 'Tắt Âm' : 'Âm Thanh'}
          </button>

          <button
            type="button"
            data-testid="save-now-btn"
            className="xianxia-btn xianxia-btn-ink"
            onClick={() => {
              soundEngine.unlock();
              onSaveNow();
            }}
            style={{ padding: '4px 8px', fontSize: '0.74rem' }}
          >
            Lưu
          </button>

          {!confirmReset ? (
            <button
              type="button"
              data-testid="reset-save-btn"
              className="xianxia-btn xianxia-btn-crimson"
              onClick={() => {
                soundEngine.unlock();
                soundEngine.playSfx('UI_Click_clk');
                setConfirmReset(true);
              }}
              style={{ padding: '4px 8px', fontSize: '0.74rem' }}
            >
              Tạo Lại
            </button>
          ) : (
            <div style={{ display: 'flex', gap: '3px' }}>
              <button
                type="button"
                data-testid="confirm-reset-btn"
                className="xianxia-btn xianxia-btn-crimson"
                onClick={() => {
                  setConfirmReset(false);
                  onResetSave();
                }}
                style={{ padding: '4px 7px', fontSize: '0.72rem' }}
              >
                Xác Nhận
              </button>
              <button
                type="button"
                className="xianxia-btn xianxia-btn-ink"
                onClick={() => setConfirmReset(false)}
                style={{ padding: '4px 7px', fontSize: '0.72rem' }}
              >
                Hủy
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
