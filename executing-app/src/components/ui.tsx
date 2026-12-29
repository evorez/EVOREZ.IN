import { useEffect, useId, type ButtonHTMLAttributes, type HTMLAttributes, type ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { X } from 'lucide-react';

export const cn = (...values: Array<string | false | null | undefined>) => values.filter(Boolean).join(' ');

export function Button({ className, variant = 'secondary', size = 'medium', type = 'button', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'ghost' | 'danger'; size?: 'small' | 'medium' | 'large' }) {
  return <button type={type} className={cn('button', `button-${variant}`, `button-${size}`, className)} {...props} />;
}

export function Card({ className, children, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <section className={cn('card', className)} {...props}>{children}</section>;
}

export function Badge({ children, tone = 'neutral', className }: { children: ReactNode; tone?: 'neutral' | 'accent' | 'success' | 'warning'; className?: string }) {
  return <span className={cn('badge', `badge-${tone}`, className)}>{children}</span>;
}

export function ProgressRing({ value, size = 132, label, caption, color = 'var(--accent)' }: { value: number; size?: number; label?: string; caption?: string; color?: string }) {
  const safe = Math.max(0, Math.min(100, value));
  return (
    <div className="progress-ring" style={{ width: size, height: size }}>
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <circle className="ring-track" cx="60" cy="60" r="50" />
        <circle className="ring-value" cx="60" cy="60" r="50" pathLength="100" stroke={color} strokeDasharray="100" strokeDashoffset={100 - safe} />
      </svg>
      <div className="ring-copy"><strong>{label ?? `${safe}%`}</strong>{caption && <span>{caption}</span>}</div>
    </div>
  );
}

export function ProgressBar({ value, className, label = 'Progress' }: { value: number; className?: string; label?: string }) {
  return <div className={cn('progress-bar', className)} role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(value)}><span style={{ width: `${Math.max(0, Math.min(100, value))}%` }} /></div>;
}

export function PageHeader({ eyebrow, title, description, actions }: { eyebrow?: string; title: ReactNode; description?: ReactNode; actions?: ReactNode }) {
  return <header className="page-header"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1>{description && <p>{description}</p>}</div>{actions && <div className="page-actions">{actions}</div>}</header>;
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (checked: boolean) => void; label: string }) {
  return <button type="button" role="switch" aria-checked={checked} aria-label={label} className={cn('toggle', checked && 'is-on')} onClick={() => onChange(!checked)}><span /></button>;
}

export function Modal({ open, onClose, title, children, wide = false }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  const titleId = useId();
  const reduceMotion = useReducedMotion();
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && <motion.div className="modal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: reduceMotion ? 0 : 0.18 }} onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
        <motion.div role="dialog" aria-modal="true" aria-labelledby={titleId} className={cn('modal', wide && 'modal-wide')} initial={{ opacity: 0, y: reduceMotion ? 0 : 16, scale: reduceMotion ? 1 : 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: reduceMotion ? 0 : 10, scale: reduceMotion ? 1 : 0.98 }} transition={{ type: 'spring', stiffness: 360, damping: 30 }}>
          <div className="modal-heading"><h2 id={titleId}>{title}</h2><Button variant="ghost" size="small" className="icon-button" onClick={onClose} aria-label="Close dialog"><X size={18} /></Button></div>
          {children}
        </motion.div>
      </motion.div>}
    </AnimatePresence>
  );
}

export function EmptyState({ icon, title, description, action }: { icon?: ReactNode; title: string; description: string; action?: ReactNode }) {
  return <div className="empty-state">{icon && <div className="empty-icon">{icon}</div>}<h3>{title}</h3><p>{description}</p>{action}</div>;
}

export function Logo({ compact = false }: { compact?: boolean }) {
  return <div className={cn('brand-lockup', compact && 'brand-compact')}><img src="/assets/projects/executing.webp" alt="" width="38" height="38" /><span>E<span className="brand-x">x</span>ecuting</span></div>;
}

export function SectionTitle({ title, meta, action }: { title: string; meta?: ReactNode; action?: ReactNode }) {
  return <div className="section-title"><div><h2>{title}</h2>{meta && <span>{meta}</span>}</div>{action}</div>;
}
