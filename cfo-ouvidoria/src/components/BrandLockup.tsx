import { LOGO_URL } from '../config';
import { cn } from '../lib/cn';

/** Assinatura visual do CFO: brasão + "CENTRO de FORMAÇÃO / de OFICIAIS". */
export function BrandLockup({ tone = 'light', compact, className }: { tone?: 'light' | 'dark'; compact?: boolean; className?: string }) {
  const word = tone === 'light' ? 'text-white' : 'text-ink';
  const link = tone === 'light' ? 'text-gold-400' : 'text-brand-600 dark:text-gold-400';
  return (
    <div className={cn('flex items-center gap-3 select-none', className)}>
      <img src={LOGO_URL} alt="Brasão do Centro de Formação de Oficiais" className={cn('w-auto shrink-0 drop-shadow-[0_4px_12px_rgba(0,0,0,0.35)]', compact ? 'h-10' : 'h-12')} />
      {!compact && (
        <div className="flex flex-col leading-none">
          <div className="flex items-baseline gap-1">
            <span className={cn('font-display text-[19px] font-bold tracking-tight italic', word)}>CENTRO</span>
            <span className={cn('font-serif text-[11px] italic', link)}>de</span>
            <span className={cn('font-display text-[19px] font-bold tracking-tight italic', word)}>FORMAÇÃO</span>
          </div>
          <div className="-mt-0.5 flex items-baseline gap-1">
            <span className={cn('font-serif text-[11px] italic', link)}>de</span>
            <span className={cn('font-display text-[17px] font-semibold tracking-[0.22em]', word)}>OFICIAIS</span>
          </div>
        </div>
      )}
    </div>
  );
}
