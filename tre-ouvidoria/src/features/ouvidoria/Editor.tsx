import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import {
  ALargeSmall,
  Bold,
  ChevronsDownUp,
  Code,
  EyeOff,
  Image,
  Italic,
  Link,
  List,
  Minus,
  Palette,
  Quote,
  Strikethrough,
  TextAlignCenter,
  TextAlignEnd,
  TextAlignJustify,
  TextAlignStart,
  Type,
  Underline,
  WandSparkles,
} from 'lucide-react';
import { cn } from '../../lib/cn';
import { aroundEdit, applyEdit, lineEdit, type TextEdit } from '../../lib/editor';
import { safeHref, safeImage } from '../../lib/bbcode';
import { Kbd } from '../../components/ui/primitives';

const COLORS = [
  { hex: '#a8141c', name: 'Vermelho TRE' },
  { hex: '#c4232a', name: 'Vermelho' },
  { hex: '#e96f73', name: 'Vermelho claro' },
  { hex: '#d97706', name: 'Dourado escuro' },
  { hex: '#f59e0b', name: 'Dourado' },
  { hex: '#15803d', name: 'Verde' },
  { hex: '#1d4ed8', name: 'Azul' },
  { hex: '#7c3aed', name: 'Roxo' },
  { hex: '#1a1112', name: 'Preto' },
  { hex: '#6b7280', name: 'Cinza' },
];
const SIZES = [10, 12, 14, 16, 18, 22, 26, 32];
const FONTS = ['Arial', 'Verdana', 'Georgia', 'Times New Roman', 'Trebuchet MS', 'Courier New', 'Poppins'];

/** Aplica a edição mantendo o desfazer (Ctrl+Z) do navegador quando possível. */
function applyToTextarea(ta: HTMLTextAreaElement, e: TextEdit, onFallback: (text: string) => void) {
  ta.focus();
  ta.setSelectionRange(e.from, e.to);
  let ok = false;
  try {
    ok = document.execCommand('insertText', false, e.insert);
  } catch {
    ok = false;
  }
  if (ok && ta.value.slice(e.from, e.from + e.insert.length) === e.insert) {
    ta.setSelectionRange(e.start, e.end);
    return;
  }
  const next = applyEdit(ta.value, e);
  onFallback(next.text);
  requestAnimationFrame(() => {
    ta.focus();
    ta.setSelectionRange(next.start, next.end);
  });
}

function ToolButton({ title, onClick, children, active }: { title: string; onClick: () => void; children: ReactNode; active?: boolean }) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={cn(
        'grid size-8 shrink-0 place-items-center rounded-lg text-ink-2 transition hover:bg-card hover:text-ink hover:shadow-sm',
        active && 'bg-card text-brand-700 shadow-sm ring-1 ring-line dark:text-gold-300',
      )}
    >
      {children}
    </button>
  );
}

const Divider = () => <span className="mx-1 h-5 w-px shrink-0 bg-line-strong/70" />;

/** Botão com painel flutuante (fecha com Esc ou clique fora). */
function Popover({
  title,
  icon,
  children,
  width = 'w-64',
  align = 'left',
}: {
  title: string;
  icon: ReactNode;
  children: (close: () => void) => ReactNode;
  width?: string;
  align?: 'left' | 'right';
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: globalThis.KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);
  return (
    <div ref={ref} className="relative">
      <ToolButton title={title} onClick={() => setOpen((o) => !o)} active={open}>
        {icon}
      </ToolButton>
      {open && (
        <div
          className={cn(
            'absolute top-10 z-30 animate-fade-in rounded-xl border border-line bg-card p-3 shadow-lift',
            'max-sm:fixed max-sm:inset-x-4 max-sm:top-1/4 max-sm:w-auto',
            align === 'left' ? 'left-0' : 'right-0',
            width,
          )}
        >
          <p className="mb-2 text-[10px] font-bold tracking-[0.14em] text-ink-3 uppercase">{title}</p>
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  );
}

const miniField =
  'h-9 w-full rounded-lg border border-line bg-sunken px-2.5 text-sm text-ink outline-none placeholder:text-ink-3/70 focus:border-brand-500 focus:bg-card focus:ring-2 focus:ring-brand-500/15';

function LinkForm({ initialText, onInsert }: { initialText: string; onInsert: (url: string, text: string) => void }) {
  const [url, setUrl] = useState('');
  const [text, setText] = useState(initialText);
  const valid = safeHref(url) !== null;
  return (
    <form
      className="space-y-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (valid) onInsert(url.trim(), text);
      }}
    >
      <input autoFocus className={miniField} placeholder="https://..." value={url} onChange={(e) => setUrl(e.target.value)} />
      <input className={miniField} placeholder="Texto do link (opcional)" value={text} onChange={(e) => setText(e.target.value)} />
      <button disabled={!valid} className="h-8 w-full rounded-lg bg-brand-700 text-xs font-semibold text-white transition hover:bg-brand-800 disabled:opacity-40">
        Inserir link
      </button>
    </form>
  );
}

function ImageForm({ onInsert }: { onInsert: (url: string) => void }) {
  const [url, setUrl] = useState('');
  const src = safeImage(url);
  return (
    <form
      className="space-y-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (src) onInsert(src);
      }}
    >
      <input autoFocus className={miniField} placeholder="https://i.imgur.com/..." value={url} onChange={(e) => setUrl(e.target.value)} />
      {src && (
        <div className="grid h-24 place-items-center overflow-hidden rounded-lg border border-line bg-sunken">
          <img src={src} alt="" className="max-h-24 max-w-full object-contain" />
        </div>
      )}
      <button disabled={!src} className="h-8 w-full rounded-lg bg-brand-700 text-xs font-semibold text-white transition hover:bg-brand-800 disabled:opacity-40">
        Inserir imagem
      </button>
    </form>
  );
}

export function Editor({
  value,
  onChange,
  onTemplate,
  templateLabel,
  invalid,
}: {
  value: string;
  onChange: (v: string) => void;
  onTemplate?: () => void;
  templateLabel?: string;
  invalid?: boolean;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const [custom, setCustom] = useState('#a8141c');

  const run = (make: (text: string, start: number, end: number) => TextEdit) => {
    const ta = ref.current;
    if (!ta) return;
    applyToTextarea(ta, make(ta.value, ta.selectionStart, ta.selectionEnd), onChange);
  };
  const wrap = (open: string, close: string) => run((t, s, e) => aroundEdit(t, s, e, open, close));
  const selection = () => {
    const ta = ref.current;
    return ta ? ta.value.slice(ta.selectionStart, ta.selectionEnd) : '';
  };

  const insertList = () =>
    run((t, s, e) => {
      const selected = t.slice(s, e);
      if (selected.trim()) {
        const items = selected
          .split('\n')
          .filter((l) => l.trim())
          .map((l) => `[*]${l.trim()}`)
          .join('\n');
        const insert = `[list]\n${items}\n[/list]`;
        return { from: s, to: e, insert, start: s + insert.length, end: s + insert.length };
      }
      return lineEdit(t, s, '[list]\n[*]\n[/list]', 10);
    });

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey) return;
    const k = e.key.toLowerCase();
    const map: Record<string, [string, string]> = { b: ['[b]', '[/b]'], i: ['[i]', '[/i]'], u: ['[u]', '[/u]'] };
    if (map[k]) {
      e.preventDefault();
      wrap(...map[k]);
    }
  };

  return (
    <div
      className={cn(
        'overflow-visible rounded-2xl border bg-sunken transition focus-within:border-brand-500 focus-within:ring-4 focus-within:ring-brand-500/15',
        invalid ? 'border-red-300 dark:border-red-800/70' : 'border-line',
      )}
    >
      <div className="no-scrollbar flex flex-wrap items-center gap-0.5 rounded-t-2xl border-b border-line bg-sunken/80 px-2 py-1.5">
        <ToolButton title="Negrito (Ctrl+B)" onClick={() => wrap('[b]', '[/b]')}>
          <Bold className="size-4" />
        </ToolButton>
        <ToolButton title="Itálico (Ctrl+I)" onClick={() => wrap('[i]', '[/i]')}>
          <Italic className="size-4" />
        </ToolButton>
        <ToolButton title="Sublinhado (Ctrl+U)" onClick={() => wrap('[u]', '[/u]')}>
          <Underline className="size-4" />
        </ToolButton>
        <ToolButton title="Riscado" onClick={() => wrap('[strike]', '[/strike]')}>
          <Strikethrough className="size-4" />
        </ToolButton>
        <Divider />
        <Popover title="Tamanho do texto" icon={<ALargeSmall className="size-4" />} width="w-56">
          {(close) => (
            <div className="grid grid-cols-4 gap-1">
              {SIZES.map((s) => (
                <button
                  key={s}
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    wrap(`[size=${s}]`, '[/size]');
                    close();
                  }}
                  className="flex h-12 flex-col items-center justify-center rounded-lg border border-line bg-sunken text-ink transition hover:border-brand-400 hover:bg-card"
                >
                  <span style={{ fontSize: Math.min(s, 22) }} className="leading-none font-semibold">
                    Aa
                  </span>
                  <span className="mt-0.5 text-[9px] text-ink-3">{s}px</span>
                </button>
              ))}
            </div>
          )}
        </Popover>
        <Popover title="Cor do texto" icon={<Palette className="size-4" />} width="w-60">
          {(close) => (
            <div>
              <div className="grid grid-cols-5 gap-1.5">
                {COLORS.map((c) => (
                  <button
                    key={c.hex}
                    type="button"
                    title={c.name}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      wrap(`[color=${c.hex}]`, '[/color]');
                      close();
                    }}
                    className="size-9 rounded-lg ring-1 ring-black/10 transition hover:scale-110 dark:ring-white/15"
                    style={{ background: c.hex }}
                  />
                ))}
              </div>
              <div className="mt-2.5 flex items-center gap-2 border-t border-line pt-2.5">
                <input type="color" value={custom} onChange={(e) => setCustom(e.target.value)} className="size-9 cursor-pointer rounded-lg border border-line bg-transparent p-0.5" aria-label="Escolher outra cor" />
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    wrap(`[color=${custom}]`, '[/color]');
                    close();
                  }}
                  className="h-9 flex-1 rounded-lg border border-line text-xs font-semibold text-ink-2 transition hover:bg-sunken"
                >
                  Usar {custom.toUpperCase()}
                </button>
              </div>
            </div>
          )}
        </Popover>
        <Popover title="Fonte" icon={<Type className="size-4" />} width="w-52">
          {(close) => (
            <div className="flex flex-col">
              {FONTS.map((f) => (
                <button
                  key={f}
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    wrap(`[font=${f}]`, '[/font]');
                    close();
                  }}
                  className="rounded-lg px-2.5 py-1.5 text-left text-sm text-ink-2 transition hover:bg-sunken hover:text-ink"
                  style={{ fontFamily: `"${f}", sans-serif` }}
                >
                  {f}
                </button>
              ))}
            </div>
          )}
        </Popover>
        <Divider />
        <ToolButton title="Alinhar à esquerda" onClick={() => wrap('[left]', '[/left]')}>
          <TextAlignStart className="size-4" />
        </ToolButton>
        <ToolButton title="Centralizar" onClick={() => wrap('[center]', '[/center]')}>
          <TextAlignCenter className="size-4" />
        </ToolButton>
        <ToolButton title="Alinhar à direita" onClick={() => wrap('[right]', '[/right]')}>
          <TextAlignEnd className="size-4" />
        </ToolButton>
        <ToolButton title="Justificar" onClick={() => wrap('[justify]', '[/justify]')}>
          <TextAlignJustify className="size-4" />
        </ToolButton>
        <Divider />
        <ToolButton title="Lista" onClick={insertList}>
          <List className="size-4" />
        </ToolButton>
        <ToolButton title="Citação" onClick={() => wrap('[quote]', '[/quote]')}>
          <Quote className="size-4" />
        </ToolButton>
        <ToolButton title="Código" onClick={() => wrap('[code]', '[/code]')}>
          <Code className="size-4" />
        </ToolButton>
        <ToolButton title="Spoiler" onClick={() => wrap('[spoiler]', '[/spoiler]')}>
          <ChevronsDownUp className="size-4" />
        </ToolButton>
        <ToolButton title="Conteúdo oculto (hide)" onClick={() => wrap('[hide]', '[/hide]')}>
          <EyeOff className="size-4" />
        </ToolButton>
        <ToolButton title="Linha horizontal" onClick={() => run((t, s) => lineEdit(t, s, '[hr]'))}>
          <Minus className="size-4" />
        </ToolButton>
        <Divider />
        <Popover title="Inserir link" icon={<Link className="size-4" />} align="right">
          {(close) => (
            <LinkForm
              initialText={selection()}
              onInsert={(url, text) => {
                run((_t, s, e) => {
                  const label = text.trim();
                  const insert = label ? `[url=${url}]${label}[/url]` : `[url]${url}[/url]`;
                  return { from: s, to: e, insert, start: s + insert.length, end: s + insert.length };
                });
                close();
              }}
            />
          )}
        </Popover>
        <Popover title="Inserir imagem" icon={<Image className="size-4" />} align="right">
          {(close) => (
            <ImageForm
              onInsert={(url) => {
                run((_t, s, e) => {
                  const insert = `[img]${url}[/img]`;
                  return { from: s, to: e, insert, start: s + insert.length, end: s + insert.length };
                });
                close();
              }}
            />
          )}
        </Popover>
      </div>
      <textarea
        ref={ref}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={onKeyDown}
        rows={12}
        spellCheck
        placeholder="Explique a proposta com detalhes: o que é, onde se aplica, como deve ficar e por que é importante para a companhia."
        className="block min-h-[280px] w-full resize-y bg-transparent px-4 py-3.5 text-[14px] leading-relaxed text-ink outline-none placeholder:text-ink-3/70"
      />
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-b-2xl border-t border-line px-3 py-2 text-[11px] text-ink-3">
        {onTemplate ? (
          <button type="button" onClick={onTemplate} className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 font-semibold text-brand-700 transition hover:bg-brand-50 dark:text-gold-300 dark:hover:bg-white/5">
            <WandSparkles className="size-3.5" />
            {templateLabel ?? 'Usar modelo'}
          </button>
        ) : (
          <span>Escolha o tipo para liberar um modelo pronto.</span>
        )}
        <span className="hidden items-center gap-1 sm:flex">
          <Kbd>Ctrl</Kbd>+<Kbd>B</Kbd> <Kbd>I</Kbd> <Kbd>U</Kbd>
        </span>
        <span className="tabular-nums">{value.trim().length.toLocaleString('pt-BR')} caracteres</span>
      </div>
    </div>
  );
}
