import { Minus, Plus, Type } from 'lucide-react';
import { cn } from '../../lib/cn';
import { ZOOM_LABEL, type Zoom } from './zoom';

/** Os 3 níveis de tamanho do texto do roteiro/manual (salvo em tre_text_zoom). */
export function ZoomControl({ zoom, onChange, className }: { zoom: Zoom; onChange: (fn: (z: Zoom) => Zoom) => void; className?: string }) {
  const btn = 'grid size-10 place-items-center text-ink-3 transition hover:text-brand-700 disabled:opacity-30 dark:hover:text-brand-400';
  return (
    <div className={cn('flex items-center rounded-xl border border-line bg-card shadow-sm', className)}>
      <button onClick={() => onChange((z) => Math.max(0, z - 1) as Zoom)} disabled={zoom <= 0} className={btn} title="Diminuir fonte" aria-label="Diminuir fonte">
        <Minus className="size-4" />
      </button>
      <span className="flex w-16 items-center justify-center gap-1 border-x border-line text-xs font-semibold text-ink-3 tabular-nums">
        <Type className="size-3.5" /> {ZOOM_LABEL[zoom]}
      </span>
      <button onClick={() => onChange((z) => Math.min(2, z + 1) as Zoom)} disabled={zoom >= 2} className={btn} title="Aumentar fonte" aria-label="Aumentar fonte">
        <Plus className="size-4" />
      </button>
    </div>
  );
}
