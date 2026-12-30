import type { ReactNode } from 'react';
import { useEffect } from 'react';
import { QUALITY_COLORS, QUALITY_LABELS } from '../../data/palette';
import { getRealmDisplayName } from '../../data/realms';
import type { CultivationPath, QualityTier } from '../../types/game';

function trimDecimal(val: number): string {
  const fixed = val >= 100 ? val.toFixed(0) : val >= 10 ? val.toFixed(1) : val.toFixed(2);
  return fixed.replace(/\.?0+$/, '').replace('.', ',');
}

/**
 * Formats numbers using Vietnamese Xianxia units (`Vạn`, `Triệu`, `Ức`, `Vạn Ức`).
 */
export function formatXianxiaNumber(n: number): string {
  if (!Number.isFinite(n)) return '0';
  const sign = n < 0 ? '-' : '';
  const abs = Math.abs(n);
  if (abs < 10_000) {
    return `${sign}${Math.round(abs).toLocaleString('vi-VN')}`;
  }
  if (abs < 1_000_000) {
    return `${sign}${trimDecimal(abs / 10_000)} Vạn`;
  }
  if (abs < 100_000_000) {
    return `${sign}${trimDecimal(abs / 1_000_000)} Triệu`;
  }
  if (abs < 1_000_000_000_000) {
    return `${sign}${trimDecimal(abs / 100_000_000)} Ức`;
  }
  return `${sign}${trimDecimal(abs / 1_000_000_000_000)} Vạn Ức`;
}

export interface QualityBadgeProps {
  quality: QualityTier;
  label?: string;
  className?: string;
}

export function QualityBadge({ quality, label, className }: QualityBadgeProps) {
  const color = QUALITY_COLORS[quality];
  return (
    <span
      className={`q-${quality}${className ? ` ${className}` : ''}`}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        padding: '1px 7px',
        borderRadius: '6px',
        fontSize: '0.72rem',
        fontWeight: 700,
        color,
        border: `1px solid ${color}`,
        background: 'rgba(16, 23, 30, 0.72)',
        whiteSpace: 'nowrap',
      }}
      data-quality={quality}
    >
      {label ?? QUALITY_LABELS[quality]}
    </span>
  );
}

export interface InkCardProps {
  title?: ReactNode;
  extra?: ReactNode;
  variant?: 'ink' | 'parchment';
  children: ReactNode;
  className?: string;
  style?: React.CSSProperties;
}

export function InkCard({
  title,
  extra,
  variant = 'ink',
  children,
  className,
  style,
}: InkCardProps) {
  const baseClass = variant === 'parchment' ? 'parchment-card' : 'ink-card';
  return (
    <section className={`${baseClass}${className ? ` ${className}` : ''}`} style={style}>
      {(title || extra) && (
        <header
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px',
            marginBottom: '10px',
            paddingBottom: '6px',
            borderBottom:
              variant === 'parchment'
                ? '1px solid rgba(35, 32, 27, 0.25)'
                : '1px solid rgba(214, 166, 79, 0.28)',
          }}
        >
          {title ? (
            <h3
              style={{
                margin: 0,
                fontSize: '0.98rem',
                fontWeight: 700,
                color: variant === 'parchment' ? '#23201b' : '#ebc046',
              }}
            >
              {title}
            </h3>
          ) : (
            <span />
          )}
          {extra && <div>{extra}</div>}
        </header>
      )}
      {children}
    </section>
  );
}

export interface ModalProps {
  open: boolean;
  title: ReactNode;
  onClose?: () => void;
  closeLabel?: string;
  maxWidth?: number;
  children: ReactNode;
}

export function Modal({
  open,
  title,
  onClose,
  closeLabel = 'Đóng',
  maxWidth = 560,
  children,
}: ModalProps) {
  useEffect(() => {
    if (!open || !onClose) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget && onClose) onClose();
      }}
    >
      <div className="modal-panel" style={{ maxWidth: `${maxWidth}px` }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px',
            marginBottom: '12px',
            paddingBottom: '8px',
            borderBottom: '1px solid rgba(214, 166, 79, 0.35)',
          }}
        >
          <h2 style={{ margin: 0, fontSize: '1.1rem', color: '#ebc046' }}>{title}</h2>
          {onClose && (
            <button
              type="button"
              className="xianxia-btn xianxia-btn-ink"
              onClick={onClose}
              aria-label={closeLabel}
              style={{ padding: '4px 10px', fontSize: '0.78rem' }}
            >
              {closeLabel}
            </button>
          )}
        </div>
        {children}
      </div>
    </div>
  );
}

export interface ToastItem {
  id: string;
  message: string;
  quality?: QualityTier;
}

export function ToastFeed({ toasts }: { toasts: ToastItem[] }) {
  if (toasts.length === 0) return null;
  return (
    <div className="toast-stack" aria-live="polite">
      {toasts.map((t) => {
        const borderColor = t.quality ? QUALITY_COLORS[t.quality] : '#d6a64f';
        return (
          <div
            key={t.id}
            className="xianxia-toast"
            style={{ borderColor }}
          >
            {t.message}
          </div>
        );
      })}
    </div>
  );
}

export function CloudTransitionOverlay({ active }: { active: boolean }) {
  if (!active) return null;
  return <div className="cloud-transition-overlay" aria-hidden="true" />;
}

export interface RealmBadgeProps {
  path: CultivationPath;
  level: number;
  subLayer?: number;
  className?: string;
}

export function RealmBadge({ path, level, subLayer = 0, className }: RealmBadgeProps) {
  const isTi = path === 'ti';
  const realmName = getRealmDisplayName(path, level, subLayer);
  return (
    <span
      className={`realm-badge${className ? ` ${className}` : ''}`}
      style={{
        background: isTi ? 'rgba(214, 166, 79, 0.16)' : 'rgba(79, 158, 133, 0.18)',
        borderColor: isTi ? '#d6a64f' : '#4f9e85',
        color: isTi ? '#f5dca4' : '#a8ead4',
      }}
      data-path={path}
      data-level={level}
    >
      <span>{isTi ? 'Luyện Thể' : 'Tu Pháp'}</span>
      <span aria-hidden="true">·</span>
      <strong>{realmName}</strong>
    </span>
  );
}
