import { memo, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { ChevronRight, CircleAlert, CircleCheck, Check, Code, Copy, Info, Split, TriangleAlert } from 'lucide-react';
import { ART } from '../../config';
import type { Block } from '../../lib/blocks';
import type { AnchorSet } from '../../lib/branches';
import { stripTags } from '../../lib/bbcode';
import { copyText } from '../../lib/clipboard';
import { cn } from '../../lib/cn';
import { RichText } from '../../components/RichText';

export interface LineStatus {
  clicked: boolean;
  skipped: boolean;
}

function useCopied() {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const flash = () => {
    setCopied(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), 2000);
  };
  return [copied, flash] as const;
}

interface CopyableProps extends LineStatus {
  block: Block;
  html: string;
  zoomClass: string;
  onInteract: (id: string) => void;
  answerHtml?: string;
}

/** Linha clicável: copia o texto e marca o progresso (title / line / p). */
export const CopyableLine = memo(function CopyableLine({ block, html, clicked, skipped, zoomClass, onInteract, answerHtml }: CopyableProps) {
  const [copied, flash] = useCopied();
  const handle = () => {
    copyText(stripTags(html || ''));
    flash();
    onInteract(block.id);
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handle();
    }
  };
  const CopyIcon = copied ? Check : Copy;

  if (block.tag === 'title') {
    return (
      <div
        id={`blk-${block.id}`}
        role="button"
        data-line={block.id}
        tabIndex={0}
        onClick={handle}
        onKeyDown={onKey}
        className={cn(
          'group mt-10 mb-4 flex scroll-mt-40 items-center justify-between gap-4 rounded-2xl border px-4 py-3.5 transition select-none',
          skipped ? 'border-red-200 bg-red-50 dark:border-red-900/50 dark:bg-red-950/30' : 'border-transparent hover:border-line hover:bg-card',
        )}
      >
        <div className="flex min-w-0 items-center gap-3.5">
          <span className={cn('h-7 w-1.5 shrink-0 rounded-full transition', clicked ? 'bg-gold-400' : skipped ? 'bg-red-500' : 'bg-brand-600')} />
          <h3 className={cn('font-display text-xl font-semibold tracking-wide uppercase md:text-2xl', skipped ? 'text-red-600 dark:text-red-400' : 'text-ink group-hover:text-brand-700 dark:group-hover:text-brand-400')}>
            <RichText text={html} />
          </h3>
        </div>
        <span className={cn('shrink-0 transition', copied ? 'text-emerald-600' : clicked ? 'text-gold-500' : 'text-ink-3/60 group-hover:text-brand-600')}>
          {clicked && !copied ? <CircleCheck className="size-5" /> : <CopyIcon className="size-5" />}
        </span>
      </div>
    );
  }

  if (block.tag === 'p') {
    return (
      <div
        role="button"
        data-line={block.id}
        tabIndex={0}
        onClick={handle}
        onKeyDown={onKey}
        className={cn(
          'group mb-3 flex items-start gap-3.5 rounded-2xl border px-4 py-3.5 transition',
          skipped
            ? 'border-red-200 bg-red-50 dark:border-red-900/50 dark:bg-red-950/30'
            : clicked
              ? 'border-line bg-sunken/60 opacity-70'
              : 'border-line bg-card shadow-card hover:border-brand-300 dark:hover:border-brand-800',
        )}
      >
        <span className="mt-0.5 shrink-0">
          {clicked ? (
            <CircleCheck className="size-5 text-brand-600" />
          ) : skipped ? (
            <CircleAlert className="size-5 text-red-500" />
          ) : (
            <span className="block size-5 rounded-full border-2 border-line-strong transition group-hover:border-brand-500" />
          )}
        </span>
        <div className="min-w-0 flex-1">
          <p className="mb-0.5 text-[10px] font-bold tracking-[0.16em] text-ink-3 uppercase">Pergunta</p>
          <p className={cn(zoomClass, 'leading-relaxed font-medium text-ink', clicked && 'line-through decoration-ink-3/40')}>
            <RichText text={html} />
          </p>
          {answerHtml && (
            <div className={cn('mt-2.5 border-l-2 border-brand-300 pl-3 dark:border-brand-800', skipped && 'opacity-60')}>
              <p className="mb-0.5 text-[10px] font-bold tracking-[0.16em] text-brand-700 uppercase dark:text-brand-400">Resposta</p>
              <p className="text-sm leading-relaxed text-ink-2 italic">
                <RichText text={answerHtml} />
              </p>
            </div>
          )}
        </div>
        <span className={cn('shrink-0 rounded-lg p-1.5 transition', copied ? 'text-emerald-600' : 'text-ink-3/60 group-hover:bg-brand-50 group-hover:text-brand-700 dark:group-hover:bg-brand-900/30')}>
          <CopyIcon className="size-4" />
        </span>
      </div>
    );
  }

  return (
    <div
      role="button"
      data-line={block.id}
      tabIndex={0}
      onClick={handle}
      onKeyDown={onKey}
      className={cn(
        'group relative mb-1 flex items-start justify-between gap-3 rounded-xl px-4 py-2 transition',
        clicked ? 'opacity-55' : skipped ? 'bg-red-50 ring-1 ring-red-200 dark:bg-red-950/30 dark:ring-red-900/50' : 'hover:bg-card hover:shadow-card hover:ring-1 hover:ring-line',
      )}
    >
      <div className="flex min-w-0 items-start gap-3">
        <span className={cn('mt-[0.6em] size-1.5 shrink-0 rounded-full transition', clicked ? 'bg-brand-500/50' : skipped ? 'bg-red-500' : 'bg-line-strong group-hover:bg-brand-600')} />
        <div className={cn(zoomClass, 'leading-relaxed break-words whitespace-pre-wrap', clicked ? 'text-ink-3 line-through decoration-ink-3/40' : 'text-ink-2')}>
          <RichText text={html} />
        </div>
      </div>
      <span className={cn('mt-0.5 shrink-0 transition', copied ? 'text-emerald-600' : 'text-ink-3/50 group-hover:text-brand-600')}>
        <CopyIcon className="size-4" />
      </span>
    </div>
  );
});

/** Spoiler (s1 / s3). Fica sempre montado para preservar o estado interno (MP enviada etc.). */
export function Spoiler({ block, children, dimmed }: { block: Block; children: ReactNode; dimmed?: boolean }) {
  const [open, setOpen] = useState(false);
  const bodyRef = useRef<HTMLDivElement>(null);
  const outer = block.level === 1;
  const title = block.content && block.content.trim() !== '' ? block.content : outer ? 'Conteúdo Classificado' : 'Informação Adicional';

  // Abre automaticamente quando o sumário pede para mostrar algo que está aqui dentro.
  useEffect(() => {
    const onReveal = (e: Event) => {
      const target = document.getElementById((e as CustomEvent<string>).detail);
      if (target && bodyRef.current?.contains(target)) setOpen(true);
    };
    window.addEventListener('cfo:reveal', onReveal);
    return () => window.removeEventListener('cfo:reveal', onReveal);
  }, []);

  return (
    <div
      className={cn(
        'my-4 overflow-hidden rounded-2xl border transition-opacity duration-300',
        outer ? 'border-line bg-card shadow-card' : 'border-line bg-sunken',
        dimmed && 'opacity-45',
      )}
    >
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className={cn('flex w-full items-center gap-3 p-4 text-left transition hover:bg-sunken/70', open && 'border-b border-line')}>
        <span className={cn('grid size-7 shrink-0 place-items-center rounded-lg transition', open ? 'bg-brand-700 text-white dark:bg-brand-600' : 'bg-sunken text-ink-3 ring-1 ring-line')}>
          <ChevronRight className={cn('size-4 transition-transform duration-300', open && 'rotate-90')} />
        </span>
        <span className={cn('font-semibold tracking-wide uppercase', outer ? 'text-sm text-ink' : 'text-xs text-ink-2')}>
          <RichText text={title} />
        </span>
      </button>
      <div className={cn('grid transition-all duration-300 ease-in-out', open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0')}>
        <div className="overflow-hidden" ref={bodyRef} inert={!open}>
          <div className="p-4 pt-3 md:p-5">{children}</div>
        </div>
      </div>
    </div>
  );
}

export function BranchSelector({ set, selected, onSelect }: { set: AnchorSet; selected: string | undefined; onSelect: (set: AnchorSet, value: string) => void }) {
  const buttons = set.type === 'optional' ? [{ label: 'Sim', val: set.options[0].key }, { label: 'Não', val: 'nao' }] : set.options.map((o) => ({ label: o.label, val: o.key }));
  return (
    <div className="my-4 flex flex-col gap-3 rounded-2xl border border-gold-400/40 bg-gold-400/[0.07] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-2.5">
        <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-gold-400/20 text-gold-600 dark:text-gold-300">
          <Split className="size-4" />
        </span>
        <div>
          <p className="text-sm font-semibold text-ink">{set.label}</p>
          <p className="text-xs text-ink-3">Só o caminho escolhido entra na verificação de pulo de linha.</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {buttons.map((b) => {
          const active = selected === b.val;
          return (
            <button
              key={b.val}
              onClick={() => onSelect(set, b.val)}
              aria-pressed={active}
              className={cn(
                'h-9 rounded-xl border px-4 text-sm font-semibold transition',
                active ? 'border-brand-700 bg-brand-700 text-white shadow-sm dark:border-brand-600 dark:bg-brand-600' : 'border-line bg-card text-ink-2 hover:border-brand-500 hover:text-brand-700 dark:hover:text-brand-400',
              )}
            >
              {b.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ---------- Blocos visuais (sem clique) ----------
export function Attention({ html }: { html: string }) {
  return (
    <div className="my-4 flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 dark:border-emerald-900/50 dark:bg-emerald-950/25">
      <img src={ART.attention} alt="" className="mt-0.5 size-4 shrink-0 object-contain opacity-90" />
      <span className="text-sm leading-relaxed font-medium text-emerald-900 dark:text-emerald-200">
        <RichText text={html} />
      </span>
    </div>
  );
}

export function Answer({ html, zoomClass }: { html: string; zoomClass: string }) {
  return (
    <div className="my-2 ml-4 border-l-2 border-line pl-4 md:ml-8">
      <p className={cn(zoomClass, 'leading-relaxed text-ink-2')}>
        <span className="mr-2 text-[10px] font-bold tracking-wider text-ink-3 uppercase select-none">Resposta:</span>
        <span className="italic">
          <RichText text={html} />
        </span>
      </p>
    </div>
  );
}

export function ManualTitle({ id, html }: { id: string; html: string }) {
  return (
    <div id={`blk-${id}`} className="group relative mt-16 mb-8 scroll-mt-40">
      <span className="pointer-events-none absolute -top-8 -left-3 font-display text-[6rem] leading-none font-bold text-brand-700/[0.06] select-none md:text-[8rem] dark:text-brand-400/10">#</span>
      <div className="relative border-l-4 border-brand-700 pl-5 dark:border-brand-500">
        <h2 className="font-display text-3xl font-semibold tracking-wide text-ink uppercase md:text-5xl md:leading-[1.05]">
          <RichText text={html} />
        </h2>
      </div>
    </div>
  );
}

export function ManualSubtitle({ id, html }: { id: string; html: string }) {
  return (
    <div id={`blk-${id}`} className="group mt-10 mb-5 flex scroll-mt-40 items-center gap-3">
      <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-700 ring-1 ring-brand-200 transition group-hover:bg-brand-700 group-hover:text-white dark:bg-brand-900/30 dark:text-brand-300 dark:ring-brand-800">
        <ChevronRight className="size-4" />
      </span>
      <h3 className="font-display text-xl font-semibold tracking-wide text-ink uppercase">
        <RichText text={html} />
      </h3>
    </div>
  );
}

export function Paragraph({ html, zoomClass }: { html: string; zoomClass: string }) {
  return (
    <div className="mb-4 md:pl-11">
      <p className={cn(zoomClass, 'text-justify leading-relaxed text-ink-2')}>
        <RichText text={html} />
      </p>
    </div>
  );
}

export function Callout({ tone, title, html, zoomClass }: { tone: 'info' | 'alert'; title?: string; html: string; zoomClass: string }) {
  const info = tone === 'info';
  const Icon = info ? Info : TriangleAlert;
  return (
    <div
      className={cn(
        'my-6 flex items-start gap-3.5 rounded-2xl border p-4 md:ml-11 md:p-5',
        info ? 'border-sky-200 bg-sky-50/70 dark:border-sky-900/50 dark:bg-sky-950/25' : 'border-red-200 bg-red-50/70 dark:border-red-900/50 dark:bg-red-950/25',
      )}
    >
      <Icon className={cn('mt-0.5 size-5 shrink-0', info ? 'text-sky-600 dark:text-sky-400' : 'text-red-500')} />
      <div className="min-w-0">
        {title && <h4 className={cn('mb-1 text-[11px] font-bold tracking-[0.16em] uppercase', info ? 'text-sky-700 dark:text-sky-300' : 'text-red-700 dark:text-red-300')}>{title}</h4>}
        <div className={cn(zoomClass, 'leading-relaxed', !info && title ? 'font-semibold text-red-900 dark:text-red-100' : 'text-ink-2')}>
          <RichText text={html} />
        </div>
      </div>
    </div>
  );
}

export function Examples({ items, zoomClass }: { items: string[]; zoomClass: string }) {
  return (
    <div className="relative my-10 md:ml-11">
      <span className="absolute -top-3 left-4 z-10 flex items-center gap-1.5 rounded-lg bg-brand-700 px-2.5 py-1 text-[10px] font-bold tracking-widest text-white uppercase shadow-sm dark:bg-brand-600">
        <Code className="size-3 text-gold-300" /> {items.length > 1 ? 'Exemplos' : 'Exemplo'}
      </span>
      <div className="rounded-2xl border border-line bg-sunken p-4 pt-7 md:p-6 md:pt-8">
        <ol className="flex flex-col gap-3">
          {items.map((html, idx) => (
            <li key={idx} className={cn('flex items-start gap-3', idx > 0 && 'border-t border-dashed border-line pt-3')}>
              <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-brand-100 font-mono text-[11px] font-bold text-brand-700 dark:bg-brand-900/40 dark:text-brand-300">{idx + 1}</span>
              <div className={cn(zoomClass, 'flex-1 font-mono leading-relaxed text-ink-2 italic')}>
                <RichText text={html} />
              </div>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

export function ListItem({ kind, html, zoomClass }: { kind: 'check' | 'dot' | 'plain'; html: string; zoomClass: string }) {
  return (
    <div className={cn('group mb-2 flex items-start gap-3', kind === 'check' ? 'md:ml-16' : 'ml-2 md:ml-16')}>
      {kind === 'check' && <CircleCheck className="mt-0.5 size-4 shrink-0 text-brand-600/70 transition group-hover:text-brand-600" />}
      {kind === 'dot' && <span className="mt-[0.6em] size-1.5 shrink-0 rounded-full bg-ink-3 transition group-hover:bg-brand-600" />}
      <p className={cn(zoomClass, 'flex-1 text-justify leading-relaxed text-ink-2')}>
        <RichText text={html} />
      </p>
    </div>
  );
}
