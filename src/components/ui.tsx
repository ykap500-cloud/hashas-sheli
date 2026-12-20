import { useEffect, useRef, type ReactNode } from 'react';

export function ProgressBar({ percent, done, size = 'md' }: { percent: number; done?: boolean; size?: 'sm' | 'md' | 'lg' }) {
  return (
    <div className={`progress progress-${size}`} role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
      <div className={`progress-fill${done ? ' done' : ''}`} style={{ width: `${Math.min(100, percent)}%` }} />
    </div>
  );
}

/** חלון דו-שיח. סגירה ב-Esc או בלחיצה מחוץ לחלון = ביטול. */
export function Modal({ open, onClose, children, label }: { open: boolean; onClose: () => void; children: ReactNode; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    ref.current?.querySelector<HTMLElement>('[data-autofocus]')?.focus();
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={label} ref={ref}>
        {children}
      </div>
    </div>
  );
}

export function ConfirmDialog({
  open, title, message, confirmText, cancelText = 'ביטול', danger, onConfirm, onCancel,
}: {
  open: boolean; title: string; message: ReactNode; confirmText: string; cancelText?: string;
  danger?: boolean; onConfirm: () => void; onCancel: () => void;
}) {
  return (
    <Modal open={open} onClose={onCancel} label={title}>
      <h3 className="modal-title">{title}</h3>
      <div className="modal-body">{message}</div>
      <div className="modal-actions">
        {/* הפוקוס עובר לכפתור "ביטול" – כדי שלחיצת Enter מקרית לא תבטל סימון */}
        <button className="btn btn-ghost" data-autofocus onClick={onCancel}>{cancelText}</button>
        <button className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`} onClick={onConfirm}>{confirmText}</button>
      </div>
    </Modal>
  );
}

export function CheckIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}

export function StatCard({ label, value, sub, accent, onClick }: { label: string; value: ReactNode; sub?: ReactNode; accent?: 'gold' | 'green' | 'blue'; onClick?: () => void }) {
  const cls = `stat-card${accent ? ` accent-${accent}` : ''}${onClick ? ' clickable' : ''}`;
  const inner = (
    <>
      <div className="stat-value">{value}</div>
      <div className="stat-label">{label}</div>
      {sub && <div className="stat-sub">{sub}</div>}
      {onClick && <div className="stat-more">לפירוט ←</div>}
    </>
  );
  return onClick ? <button type="button" className={cls} onClick={onClick}>{inner}</button> : <div className={cls}>{inner}</div>;
}

export const fmtNum = (n: number) => n.toLocaleString('he-IL');
