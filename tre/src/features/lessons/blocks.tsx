import { memo, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { BookOpenCheck, Check, ChevronDown, ChevronRight, CircleCheck, Copy, CornerDownRight, ExternalLink, Laptop, PenLine, Split, Zap } from 'lucide-react';
import type { Block, ScriptLink } from '../../lib/blocks';
import type { AnchorSet } from '../../lib/branches';
import { copyText } from '../../lib/clipboard';
import { cn } from '../../lib/cn';

export const REVEAL_EVENT = 'tre:reveal';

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

interface CopyableProps {
  block: Block;
  clicked: boolean;
  skipped: boolean;
  zoomClass: string;
  onInteract: (id: string) => void;
}

/** Fala ou título: clicar copia o texto e marca o progresso. */
export const CopyableLine = memo(function CopyableLine({ block, clicked, skipped, zoomClass, onInteract }: CopyableProps) {
  const [copied, flash] = useCopied();
  const handle = () => {
    copyText(block.text);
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
        title="Copiar"
        className={cn(
          'group mt-10 mb-4 flex scroll-mt-40 items-center justify-between gap-4 rounded-2xl border px-4 py-3.5 transition select-none',
          skipped ? 'border-red-200 bg-red-50 dark:border-red-900/50 dark:bg-red-950/30' : 'border-transparent hover:border-line hover:bg-card',
        )}
      >
        <div className="flex min-w-0 items-center gap-3.5">
          <span className={cn('h-7 w-1.5 shrink-0 rounded-full transition', clicked ? 'bg-gold-400' : skipped ? 'bg-red-500' : 'bg-brand-600')} />
          <h3 className={cn('font-display text-xl font-semibold tracking-wide uppercase md:text-2xl', skipped ? 'text-red-600 dark:text-red-400' : 'text-ink group-hover:text-brand-700 dark:group-hover:text-brand-400')}>
            {block.text}
          </h3>
        </div>
        <span className={cn('shrink-0 transition', copied ? 'text-emerald-600' : clicked ? 'text-gold-500' : 'text-ink-3/60 group-hover:text-brand-600')}>
          {clicked && !copied ? <CircleCheck className="size-5" /> : <CopyIcon className="size-5" />}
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
      title="Copiar fala"
      className={cn(
        'group relative mb-1 flex items-start justify-between gap-3 rounded-xl px-4 py-2 transition',
        clicked ? 'opacity-55' : skipped ? 'bg-red-50 ring-1 ring-red-200 dark:bg-red-950/30 dark:ring-red-900/50' : 'hover:bg-card hover:shadow-card hover:ring-1 hover:ring-line',
      )}
    >
      <div className="flex min-w-0 items-start gap-3">
        <span className={cn('mt-[0.6em] size-1.5 shrink-0 rounded-full transition', clicked ? 'bg-brand-500/50' : skipped ? 'bg-red-500' : 'bg-line-strong group-hover:bg-brand-600')} />
        <div className={cn(zoomClass, 'leading-relaxed break-words whitespace-pre-wrap', clicked ? 'text-ink-3 line-through decoration-ink-3/40' : 'text-ink-2')}>{block.text}</div>
      </div>
      <span className={cn('mt-0.5 shrink-0 transition', copied ? 'text-emerald-600' : 'text-ink-3/50 group-hover:text-brand-600')}>
        <CopyIcon className="size-4" />
      </span>
    </div>
  );
});

/** Bloco recolhível. Fica sempre montado (o estado das falas dentro dele não se perde). */
export function Group({ block, children, dimmed }: { block: Block; children: ReactNode; dimmed?: boolean }) {
  const [open, setOpen] = useState(false);
  const bodyRef = useRef<HTMLDivElement>(null);

  // Abre sozinho quando o sumário pede para mostrar algo que está aqui dentro.
  useEffect(() => {
    const onReveal = (e: Event) => {
      const target = document.getElementById((e as CustomEvent<string>).detail);
      if (target && bodyRef.current?.contains(target)) setOpen(true);
    };
    window.addEventListener(REVEAL_EVENT, onReveal);
    return () => window.removeEventListener(REVEAL_EVENT, onReveal);
  }, []);

  return (
    <div className={cn('my-4 overflow-hidden rounded-2xl border border-line bg-card shadow-card transition-opacity duration-300', dimmed && 'opacity-45')}>
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className={cn('flex w-full items-center gap-3 p-4 text-left transition hover:bg-sunken/70', open && 'border-b border-line')}>
        <span className={cn('grid size-7 shrink-0 place-items-center rounded-lg transition', open ? 'bg-brand-700 text-white dark:bg-brand-600' : 'bg-sunken text-ink-3 ring-1 ring-line')}>
          <ChevronRight className={cn('size-4 transition-transform duration-300', open && 'rotate-90')} />
        </span>
        <span className="flex-1 text-sm font-semibold tracking-wide text-ink uppercase">{block.text || 'Conteúdo adicional'}</span>
        <Zap className="size-4 shrink-0 text-brand-500/70" />
      </button>
      <div className={cn('grid transition-all duration-300 ease-in-out', open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0')}>
        <div className="overflow-hidden" ref={bodyRef} inert={!open}>
          <div className="p-4 pt-3 md:p-5">{children}</div>
        </div>
      </div>
    </div>
  );
}

export function BranchSelector({ set, selected, onSelect }: { set: AnchorSet; selected: readonly string[]; onSelect: (set: AnchorSet, value: string) => void }) {
  const buttons = set.type === 'optional' ? [{ label: 'Sim', val: set.options[0].key }, { label: 'Não', val: 'nao' }] : set.options.map((o) => ({ label: o.label, val: o.key }));
  return (
    <div className="my-4 flex flex-col gap-3 rounded-2xl border border-gold-400/40 bg-gold-400/[0.07] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-2.5">
        <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-gold-400/20 text-gold-600 dark:text-gold-300">
          <Split className="size-4" />
        </span>
        <div>
          <p className="text-sm font-semibold text-ink">{set.label}</p>
          <p className="text-xs text-ink-3">{set.hint ?? 'Só o caminho escolhido entra na verificação de pulo de linha.'}</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {buttons.map((b) => {
          const active = selected.includes(b.val);
          return (
            <button
              key={b.val}
              onClick={() => onSelect(set, b.val)}
              aria-pressed={active}
              className={cn(
                'flex h-9 items-center gap-1.5 rounded-xl border px-4 text-sm font-semibold transition',
                active ? 'border-brand-700 bg-brand-700 text-white shadow-sm dark:border-brand-600 dark:bg-brand-600' : 'border-line bg-card text-ink-2 hover:border-brand-500 hover:text-brand-700 dark:hover:text-brand-400',
              )}
            >
              {set.type === 'multiple' && active && <Check className="size-3.5" />}
              {b.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ---------- Blocos visuais (sem clique) ----------
/** Orientação ao treinador (não é para enviar ao aluno). */
export function Note({ text }: { text: string }) {
  return (
    <div className="my-3 flex items-start gap-2.5 rounded-xl border-l-[3px] border-gold-400 bg-gold-400/[0.08] px-3.5 py-2.5 md:ml-4">
      <CornerDownRight className="mt-0.5 size-4 shrink-0 text-gold-600 dark:text-gold-300" />
      <p className="text-sm leading-relaxed font-medium text-ink-2">{text}</p>
    </div>
  );
}

export function Answer({ text, zoomClass }: { text: string; zoomClass: string }) {
  return (
    <div className="my-2 ml-4 border-l-2 border-emerald-400/70 pl-4 md:ml-8">
      <p className={cn(zoomClass, 'leading-relaxed text-ink-2')}>
        <span className="mr-2 text-[10px] font-bold tracking-wider text-emerald-700 uppercase select-none dark:text-emerald-400">Resposta</span>
        <span className="italic">{text}</span>
      </p>
    </div>
  );
}

const LINK_ICONS: Record<ScriptLink['icon'], typeof PenLine> = { post: PenLine, system: Laptop, check: CircleCheck, link: ExternalLink };

export function ScriptLinks({ links }: { links: ScriptLink[] }) {
  if (!links.length) return null;
  return (
    <div className="my-4 flex flex-wrap gap-2 md:ml-4">
      {links.map((l) => {
        const Icon = LINK_ICONS[l.icon];
        return (
          <a
            key={l.url + l.label}
            href={l.url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-9 items-center gap-2 rounded-xl border border-brand-200 bg-brand-50 px-3.5 text-xs font-semibold text-brand-800 transition hover:border-brand-400 hover:bg-brand-100 dark:border-brand-900 dark:bg-brand-950/40 dark:text-brand-200 dark:hover:border-brand-700"
          >
            <Icon className="size-4" /> {l.label}
            <ExternalLink className="size-3 opacity-50" />
          </a>
        );
      })}
    </div>
  );
}

/** "Orientações iniciais" do roteiro (HTML do próprio repositório). */
export function Instructions({ html }: { html: string }) {
  const [open, setOpen] = useState(true);
  if (!html.trim()) return null;
  const body = html.trim().startsWith('<li') ? `<ul>${html}</ul>` : html;
  return (
    <div className="mb-8 overflow-hidden rounded-2xl border border-brand-200 bg-card shadow-card dark:border-brand-900/60">
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex w-full items-center gap-3 bg-brand-50/70 px-5 py-3.5 text-left dark:bg-brand-950/30">
        <span className="grid size-8 place-items-center rounded-lg bg-brand-700 text-white dark:bg-brand-600">
          <BookOpenCheck className="size-4" />
        </span>
        <span className="flex-1">
          <span className="block font-display text-sm font-semibold tracking-wide text-ink uppercase">Orientações iniciais</span>
          <span className="block text-xs text-ink-3">Leia antes de começar a aplicação</span>
        </span>
        <ChevronDown className={cn('size-4 text-ink-3 transition-transform', open && 'rotate-180')} />
      </button>
      {open && (
        <div
          className="px-5 py-4 text-sm leading-relaxed text-ink-2 [&_a]:font-semibold [&_a]:text-brand-700 [&_a]:underline [&_a]:underline-offset-2 dark:[&_a]:text-brand-400 [&_li]:mb-2 [&_li]:pl-1 [&_p]:mb-3 [&_strong]:text-ink [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:marker:text-brand-500"
          dangerouslySetInnerHTML={{ __html: body }}
        />
      )}
    </div>
  );
}
