import { useState, type HTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { ChevronDown, LoaderCircle } from 'lucide-react';
import { cn } from '../../lib/cn';
import { habboHead } from '../../config';

// ---------- Card ----------
export function Card({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('rounded-2xl border border-line bg-card shadow-card', className)} {...rest} />;
}

export function CardHeader({ icon, title, subtitle, action, className }: { icon?: ReactNode; title: ReactNode; subtitle?: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cn('flex items-start justify-between gap-4 border-b border-line px-5 py-4', className)}>
      <div className="flex min-w-0 items-center gap-3">
        {icon && <div className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700 dark:bg-brand-900/40 dark:text-brand-300">{icon}</div>}
        <div className="min-w-0">
          <h3 className="truncate font-display text-[15px] font-semibold tracking-wide text-ink uppercase">{title}</h3>
          {subtitle && <p className="truncate text-xs text-ink-3">{subtitle}</p>}
        </div>
      </div>
      {action}
    </div>
  );
}

// ---------- Badge ----------
type Tone = 'neutral' | 'brand' | 'success' | 'danger' | 'warning' | 'info' | 'gold';
const TONES: Record<Tone, string> = {
  neutral: 'bg-sunken text-ink-2 ring-line',
  brand: 'bg-brand-50 text-brand-700 ring-brand-200 dark:bg-brand-900/30 dark:text-brand-300 dark:ring-brand-800',
  success: 'bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-900/25 dark:text-emerald-300 dark:ring-emerald-800/60',
  danger: 'bg-red-50 text-red-700 ring-red-200 dark:bg-red-900/25 dark:text-red-300 dark:ring-red-800/60',
  warning: 'bg-amber-50 text-amber-800 ring-amber-200 dark:bg-amber-900/25 dark:text-amber-300 dark:ring-amber-800/60',
  info: 'bg-sky-50 text-sky-700 ring-sky-200 dark:bg-sky-900/25 dark:text-sky-300 dark:ring-sky-800/60',
  gold: 'bg-gold-400/15 text-gold-600 ring-gold-400/40 dark:text-gold-300',
};

export function Badge({ tone = 'neutral', className, children, icon }: { tone?: Tone; className?: string; children: ReactNode; icon?: ReactNode }) {
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ring-inset whitespace-nowrap', TONES[tone], className)}>
      {icon}
      {children}
    </span>
  );
}

// ---------- Loading ----------
export function Spinner({ className, label }: { className?: string; label?: string }) {
  return (
    <div className={cn('flex flex-col items-center justify-center gap-3 py-16 text-ink-3', className)} role="status">
      <LoaderCircle className="size-8 animate-spin text-brand-600" />
      {label && <span className="text-xs font-semibold tracking-widest uppercase">{label}</span>}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('skeleton rounded-lg', className)} />;
}

// ---------- Empty state ----------
export function EmptyState({ icon, title, description, action, className }: { icon?: ReactNode; title: string; description?: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cn('flex flex-col items-center justify-center rounded-2xl border border-dashed border-line-strong px-6 py-14 text-center', className)}>
      {icon && <div className="mb-4 grid size-14 place-items-center rounded-2xl bg-sunken text-ink-3">{icon}</div>}
      <h4 className="font-display text-base font-semibold tracking-wide text-ink-2 uppercase">{title}</h4>
      {description && <p className="mt-1 max-w-sm text-sm text-ink-3">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

// ---------- Page header ----------
export function PageHeader({ icon, eyebrow, title, description, actions }: { icon?: ReactNode; eyebrow?: string; title: string; description?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
      <div className="flex items-center gap-4">
        {icon && (
          <div className="grid size-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-brand-600 to-brand-800 text-white shadow-[0_10px_24px_-10px_rgba(168,20,28,0.7)] ring-1 ring-brand-900/40 [&>svg]:size-7">
            {icon}
          </div>
        )}
        <div>
          {eyebrow && <p className="text-[11px] font-bold tracking-[0.18em] text-brand-600 uppercase dark:text-brand-400">{eyebrow}</p>}
          <h1 className="font-display text-2xl font-semibold tracking-wide text-ink uppercase md:text-3xl">{title}</h1>
          {description && <p className="mt-0.5 text-sm text-ink-3">{description}</p>}
        </div>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

// ---------- Form fields ----------
export function Label({ children, className, htmlFor }: { children: ReactNode; className?: string; htmlFor?: string }) {
  return (
    <label htmlFor={htmlFor} className={cn('mb-1.5 block text-[11px] font-bold tracking-[0.12em] text-ink-3 uppercase', className)}>
      {children}
    </label>
  );
}

const fieldBase =
  'w-full rounded-xl border border-line bg-sunken text-sm text-ink placeholder:text-ink-3/70 outline-none transition focus:border-brand-500 focus:bg-card focus:ring-4 focus:ring-brand-500/15';

export function Input({ className, icon, ...rest }: InputHTMLAttributes<HTMLInputElement> & { icon?: ReactNode }) {
  if (!icon) return <input className={cn(fieldBase, 'h-11 px-3.5', className)} {...rest} />;
  return (
    <div className="relative">
      <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-ink-3">{icon}</span>
      <input className={cn(fieldBase, 'h-11 pr-3.5 pl-10', className)} {...rest} />
    </div>
  );
}

export function Textarea({ className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn(fieldBase, 'resize-none p-3 leading-relaxed', className)} {...rest} />;
}

export function Select({ className, icon, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement> & { icon?: ReactNode }) {
  return (
    <div className="relative">
      {icon && <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-ink-3">{icon}</span>}
      <select className={cn(fieldBase, 'h-11 appearance-none pr-10', icon ? 'pl-10' : 'pl-3.5', className)} {...rest}>
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-ink-3" />
    </div>
  );
}

// ---------- Segmented control ----------
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  className,
  size = 'md',
}: {
  options: { value: T; label: ReactNode; activeClass?: string }[];
  value: T | undefined;
  onChange: (v: T) => void;
  className?: string;
  size?: 'sm' | 'md';
}) {
  return (
    <div className={cn('inline-flex rounded-xl border border-line bg-sunken p-1', className)} role="radiogroup">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.value)}
            className={cn(
              'flex items-center justify-center gap-1.5 rounded-lg font-semibold transition-all',
              size === 'sm' ? 'h-8 px-3 text-xs' : 'h-9 px-4 text-sm',
              active ? (o.activeClass ?? 'bg-card text-ink shadow-sm ring-1 ring-line') : 'text-ink-3 hover:text-ink',
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

// ---------- Avatar (cabeça do Habbo) ----------
export function Avatar({ nick, size = 40, className, ring }: { nick: string; size?: number; className?: string; ring?: string }) {
  const [failed, setFailed] = useState(false);
  const initials = nick.replace(/[^\p{L}\p{N}]/gu, '').slice(0, 2).toUpperCase() || '?';
  return (
    <div
      className={cn('relative grid shrink-0 place-items-center overflow-hidden rounded-xl border border-line bg-sunken', ring, className)}
      style={{ width: size, height: size }}
    >
      {failed || !nick ? (
        <span className="font-display text-xs font-semibold text-ink-3">{initials}</span>
      ) : (
        <img src={habboHead(nick)} alt={nick} loading="lazy" className="max-w-none scale-110" style={{ width: size * 1.1 }} onError={() => setFailed(true)} />
      )}
    </div>
  );
}

export function Kbd({ children }: { children: ReactNode }) {
  return <kbd className="rounded-md border border-line bg-card px-1.5 py-0.5 font-sans text-[10px] font-semibold text-ink-3 shadow-sm">{children}</kbd>;
}
