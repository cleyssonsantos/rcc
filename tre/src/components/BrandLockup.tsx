import { LOGO_URL } from '../config';
import { cn } from '../lib/cn';

/** Assinatura visual dos Treinadores: brasão + "TREINADORES / CENTRAL TRE.1". */
export function BrandLockup({ tone = 'light', compact, className }: { tone?: 'light' | 'dark'; compact?: boolean; className?: string }) {
  const word = tone === 'light' ? 'text-white' : 'text-ink';
  return (
    <div className={cn('flex items-center gap-3 select-none', className)}>
      <img src={LOGO_URL} alt="Brasão da Companhia dos Treinadores" className={cn('w-auto shrink-0 drop-shadow-[0_4px_12px_rgba(0,0,0,0.45)]', compact ? 'h-10' : 'h-12')} />
      {!compact && (
        <div className="flex flex-col leading-none">
          <span className={cn('font-display text-[21px] font-bold tracking-[0.06em]', word)}>TREINADORES</span>
          <span className="mt-1 flex items-center gap-1.5 text-[10px] font-bold tracking-[0.28em] text-brand-400 uppercase">
            <span className="h-px w-3 bg-brand-500/70" />
            Central TRE.1
          </span>
        </div>
      )}
    </div>
  );
}
