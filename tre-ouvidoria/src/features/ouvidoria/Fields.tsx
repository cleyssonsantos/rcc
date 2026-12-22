import { useState, type ReactNode } from 'react';
import { Check, Globe, Info, LoaderCircle, Lock, Mail, Medal, Pencil, Plus, RefreshCw, RotateCcw, ShieldAlert, X } from 'lucide-react';
import { cn } from '../../lib/cn';
import { Avatar, Badge } from '../../components/ui/primitives';
import { formatOrder, LIMITS, type ProposalType } from '../../lib/proposal';
import type { TopicLoad } from '../../hooks/useTopic';
import type { MinistryLoad } from '../../hooks/useMinistry';
import { mpSubject, PUBLIC_NOTICE_FOR_MP } from '../../config';
import { TYPES, typeInfo } from './typeInfo';

// ---------- etapa numerada ----------
export function Step({
  n,
  title,
  subtitle,
  done,
  last,
  aside,
  children,
}: {
  n: number;
  title: string;
  subtitle?: ReactNode;
  done: boolean;
  last?: boolean;
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="relative pl-12 sm:pl-16">
      <div className="absolute top-0 bottom-0 left-0 flex flex-col items-center">
        <div
          className={cn(
            'relative z-10 grid size-9 place-items-center rounded-xl font-display text-sm font-bold ring-1 transition-all duration-300 sm:size-11 sm:text-base',
            done ? 'bg-gold-400 text-carbon-950 shadow-glow ring-gold-500' : 'bg-card text-ink-3 shadow-card ring-line',
          )}
        >
          {done ? <Check className="size-5" strokeWidth={3} /> : String(n).padStart(2, '0')}
        </div>
        {!last && <div className={cn('mt-2 w-px flex-1 transition-colors', done ? 'bg-gradient-to-b from-gold-400/80 to-line' : 'bg-line-strong/60')} />}
      </div>
      <div className="rounded-2xl border border-line bg-card p-5 shadow-card sm:p-6">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold tracking-wide text-ink uppercase">{title}</h2>
            {subtitle && <p className="mt-0.5 text-sm text-ink-3">{subtitle}</p>}
          </div>
          {aside}
        </div>
        {children}
      </div>
    </section>
  );
}

// ---------- tipo ----------
export function TypePicker({ value, onChange }: { value: ProposalType | null; onChange: (t: ProposalType) => void }) {
  const selected = value ? typeInfo(value) : null;
  return (
    <div>
      <div className="grid gap-3 sm:grid-cols-3" role="radiogroup" aria-label="Tipo da proposta">
        {TYPES.map((t) => {
          const active = value === t.type;
          const Icon = t.icon;
          return (
            <button
              key={t.type}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onChange(t.type)}
              className={cn(
                'group relative overflow-hidden rounded-2xl border p-4 text-left transition-all duration-200',
                active
                  ? 'border-gold-400 bg-card shadow-glow'
                  : 'border-line bg-sunken hover:-translate-y-0.5 hover:border-line-strong hover:bg-card hover:shadow-card',
              )}
            >
              <span className={cn('absolute inset-x-0 top-0 h-1 bg-gradient-to-r transition-opacity', t.tone.stripe, active ? 'opacity-100' : 'opacity-0 group-hover:opacity-70')} />
              <div className="flex items-start justify-between">
                <span className={cn('grid size-11 place-items-center rounded-xl ring-1 transition-transform group-hover:scale-105', t.tone.icon)}>
                  <Icon className="size-5" />
                </span>
                <span
                  className={cn(
                    'grid size-5 place-items-center rounded-full border transition',
                    active ? 'border-gold-400 bg-gold-400 text-carbon-950' : 'border-line-strong bg-card',
                  )}
                >
                  {active && <Check className="size-3" strokeWidth={3.5} />}
                </span>
              </div>
              <p className="mt-3 font-display text-lg font-semibold tracking-wide text-ink uppercase">{t.type}</p>
              <p className="mt-0.5 text-sm leading-snug text-ink-2">{t.short}</p>
              <p className="mt-2 text-xs leading-snug text-ink-3">{t.examples}</p>
              {t.medals && (
                <span className="mt-3 inline-flex items-center gap-1 rounded-full bg-gold-400/15 px-2 py-0.5 text-[11px] font-bold text-gold-600 ring-1 ring-gold-400/40 dark:text-gold-300">
                  <Medal className="size-3.5" /> +20 medalhas
                </span>
              )}
            </button>
          );
        })}
      </div>
      {selected && (
        <div key={selected.type} className={cn('mt-4 flex animate-fade-up gap-3 rounded-xl p-4 ring-1', selected.tone.soft)}>
          <Info className="mt-0.5 size-4 shrink-0 text-ink-3" />
          <div>
            <p className="text-[11px] font-bold tracking-[0.12em] text-ink-2 uppercase">Quando usar: {selected.type}</p>
            <p className="mt-1 text-sm leading-relaxed text-ink-2">{selected.criteria}</p>
            <p className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-ink-2">
              <Medal className={cn('size-3.5', selected.medals ? 'text-gold-500' : 'text-ink-3')} /> {selected.reward}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

// ---------- autores ----------
const NICK_RE = /^[^\s/]{1,32}$/;

export function AuthorsField({ nick, coAuthors, onChange }: { nick: string; coAuthors: string[]; onChange: (list: string[]) => void }) {
  const [input, setInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const add = () => {
    const name = input.trim();
    if (!name) return;
    const all = [nick, ...coAuthors].map((a) => a.toLowerCase());
    if (!NICK_RE.test(name)) return setError('Digite um nick sem espaços nem "/".');
    if (all.includes(name.toLowerCase())) return setError('Esse nick já está na proposta.');
    if (coAuthors.length >= LIMITS.coAuthorsMax) return setError(`No máximo ${LIMITS.coAuthorsMax} coautores.`);
    onChange([...coAuthors, name]);
    setInput('');
    setError(null);
  };
  return (
    <div>
      <div className="flex flex-wrap gap-2">
        <span className="inline-flex h-10 items-center gap-2 rounded-xl border border-gold-400/50 bg-gold-400/10 pr-3 pl-1">
          <Avatar nick={nick} size={32} className="rounded-lg" />
          <span className="text-sm font-semibold text-ink">{nick}</span>
          <Lock className="size-3.5 text-gold-600 dark:text-gold-300" aria-label="Você (pelo login do fórum)" />
        </span>
        {coAuthors.map((c) => (
          <span key={c} className="inline-flex h-10 animate-fade-in items-center gap-2 rounded-xl border border-line bg-sunken pr-1.5 pl-1">
            <Avatar nick={c} size={32} className="rounded-lg" />
            <span className="text-sm font-medium text-ink-2">{c}</span>
            <button
              type="button"
              onClick={() => onChange(coAuthors.filter((x) => x !== c))}
              className="grid size-6 place-items-center rounded-md text-ink-3 transition hover:bg-red-500/10 hover:text-red-600"
              aria-label={`Remover ${c}`}
            >
              <X className="size-3.5" />
            </button>
          </span>
        ))}
      </div>
      {coAuthors.length < LIMITS.coAuthorsMax && (
        <div className="mt-3 flex gap-2">
          <input
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              setError(null);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                add();
              }
            }}
            placeholder="Adicionar coautor (nick)"
            className="h-10 min-w-0 flex-1 rounded-xl border border-line bg-sunken px-3.5 text-sm text-ink outline-none placeholder:text-ink-3/70 focus:border-brand-500 focus:bg-card focus:ring-4 focus:ring-brand-500/15"
          />
          <button
            type="button"
            onClick={add}
            disabled={!input.trim()}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-line bg-card px-3.5 text-sm font-semibold text-ink-2 transition hover:bg-sunken hover:text-ink disabled:opacity-40"
          >
            <Plus className="size-4" /> Adicionar
          </button>
        </div>
      )}
      <p className={cn('mt-2 text-xs', error ? 'text-red-600 dark:text-red-400' : 'text-ink-3')}>
        {error ?? 'Você entra automaticamente pelo login do fórum. Proposta em conjunto? Adicione os nicks: no post eles aparecem separados por " / ".'}
      </p>
    </div>
  );
}

// ---------- ordem ----------
export function OrderField({
  topic,
  value,
  width,
  manual,
  onManual,
  onRefresh,
}: {
  topic: TopicLoad;
  value: number | null;
  width: number;
  manual: boolean;
  onManual: (n: number | null) => void;
  onRefresh: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState('');
  const noAuto = topic.status === 'ok' ? topic.data.next === null : topic.status !== 'loading';
  const mustType = !manual && noAuto;
  const showInput = editing || mustType;

  const commit = () => {
    const n = Number(text);
    if (Number.isInteger(n) && n > 0 && n < 1_000_000) {
      onManual(n);
      setEditing(false);
    }
  };

  let line: ReactNode;
  if (manual) line = 'Definida por você.';
  else if (topic.status === 'loading') line = 'Lendo a última ordem no tópico da ouvidoria…';
  else if (topic.status === 'ok' && topic.data.latest !== null) line = `Automático: a última registrada é a ${formatOrder(topic.data.latest, width)}.`;
  else if (topic.status === 'ok') line = 'Nenhuma ordem encontrada no tópico. Digite a próxima.';
  else line = `${topic.message} Digite a ordem à mão.`;

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-line bg-sunken p-4 sm:flex-row sm:items-center">
      <div className="flex items-baseline gap-1.5">
        <span className="font-display text-sm font-semibold text-ink-3">Nº</span>
        {showInput ? (
          <input
            autoFocus={editing}
            inputMode="numeric"
            value={text}
            onChange={(e) => setText(e.target.value.replace(/\D/g, '').slice(0, 6))}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                commit();
              }
              if (e.key === 'Escape') setEditing(false);
            }}
            onBlur={() => text && commit()}
            placeholder={value ? formatOrder(value, width) : '01'}
            className="h-12 w-28 rounded-xl border border-line bg-card px-3 font-display text-3xl font-bold text-ink tabular-nums outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15"
          />
        ) : (
          <span className="font-display text-4xl font-bold text-ink tabular-nums">
            {topic.status === 'loading' && !manual ? <LoaderCircle className="size-7 animate-spin text-ink-3" /> : value === null ? '—' : formatOrder(value, width)}
          </span>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm text-ink-2">{line}</p>
        <p className="mt-0.5 text-xs text-ink-3">
          Sempre a ordem seguinte à última registrada (ex.: depois da 01 vem a 02). {__DEMO__ && <Badge tone="gold" className="ml-1">simulado na demonstração</Badge>}
        </p>
      </div>
      <div className="flex shrink-0 gap-2">
        {manual ? (
          <button
            type="button"
            onClick={() => {
              onManual(null);
              setText('');
              onRefresh();
            }}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-card px-3 text-xs font-semibold text-ink-2 transition hover:text-ink"
          >
            <RotateCcw className="size-3.5" /> Automático
          </button>
        ) : (
          <button
            type="button"
            onClick={onRefresh}
            disabled={topic.status === 'loading'}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-card px-3 text-xs font-semibold text-ink-2 transition hover:text-ink disabled:opacity-50"
            title="Ler o tópico de novo"
          >
            <RefreshCw className={cn('size-3.5', topic.status === 'loading' && 'animate-spin')} /> Atualizar
          </button>
        )}
        {!showInput && (
          <button
            type="button"
            onClick={() => {
              setText(value ? String(value) : '');
              setEditing(true);
            }}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-card px-3 text-xs font-semibold text-ink-2 transition hover:text-ink"
          >
            <Pencil className="size-3.5" /> Editar
          </button>
        )}
      </div>
    </div>
  );
}

// ---------- forma de envio ----------
function DeliveryOption({ active, onClick, icon, title, text }: { active: boolean; onClick: () => void; icon: ReactNode; title: string; text: string }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      onClick={onClick}
      className={cn(
        'flex items-start gap-3 rounded-2xl border p-4 text-left transition',
        active ? 'border-brand-500/70 bg-brand-50 shadow-card dark:border-brand-700 dark:bg-brand-900/20' : 'border-line bg-sunken hover:border-line-strong hover:bg-card',
      )}
    >
      <span className={cn('grid size-10 shrink-0 place-items-center rounded-xl ring-1', active ? 'bg-brand-600 text-white ring-brand-700' : 'bg-card text-ink-3 ring-line')}>{icon}</span>
      <span className="min-w-0">
        <span className="block text-sm font-semibold text-ink">{title}</span>
        <span className="mt-0.5 block text-xs leading-relaxed text-ink-3">{text}</span>
      </span>
    </button>
  );
}

export function DeliveryField({
  confidential,
  onChange,
  ministry,
  onRetry,
  orderText,
}: {
  confidential: boolean;
  onChange: (v: boolean) => void;
  ministry: MinistryLoad;
  onRetry: () => void;
  orderText: string;
}) {
  return (
    <div>
      <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Forma de envio">
        <DeliveryOption
          active={!confidential}
          onClick={() => onChange(false)}
          icon={<Globe className="size-5" />}
          title="Postar no tópico"
          text="O caminho normal: a proposta completa é publicada no tópico da ouvidoria."
        />
        <DeliveryOption
          active={confidential}
          onClick={() => onChange(true)}
          icon={<ShieldAlert className="size-5" />}
          title="Sigilosa: por MP ao Ministério"
          text="Para quando a proposta quebra sigilo (scripts de graduações, por exemplo)."
        />
      </div>

      {confidential && (
        <div className="mt-4 animate-fade-up rounded-2xl border border-line bg-sunken p-4">
          <p className="flex items-center gap-2 text-[11px] font-bold tracking-[0.12em] text-ink-3 uppercase">
            <Mail className="size-3.5" /> MP para o Ministério dos Treinadores
          </p>
          <p className="mt-2 text-sm text-ink-2">
            Título: <strong className="font-semibold text-ink">{mpSubject(orderText || '…')}</strong>
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {ministry.status === 'loading' && (
              <span className="inline-flex items-center gap-2 text-sm text-ink-3">
                <LoaderCircle className="size-4 animate-spin" /> Carregando o Ministério…
              </span>
            )}
            {ministry.status === 'error' && (
              <span className="text-sm text-red-600 dark:text-red-400">
                {ministry.message}{' '}
                <button type="button" onClick={onRetry} className="font-semibold underline underline-offset-2">
                  Tentar de novo
                </button>
              </span>
            )}
            {ministry.status === 'ok' && ministry.members.length === 0 && (
              <span className="text-sm text-red-600 dark:text-red-400">O Ministério dos Treinadores ainda não foi configurado (veja a documentação).</span>
            )}
            {ministry.status === 'ok' &&
              ministry.members.map((m) => (
                <span key={m.nick} className="inline-flex h-10 items-center gap-2 rounded-xl border border-line bg-card pr-3 pl-1">
                  <Avatar nick={m.nick} size={32} className="rounded-lg" />
                  <span className="leading-tight">
                    <span className="block text-sm font-semibold text-ink">{m.nick}</span>
                    {m.role && <span className="block text-[10px] text-ink-3">{m.role}</span>}
                  </span>
                </span>
              ))}
          </div>
          {PUBLIC_NOTICE_FOR_MP && (
            <p className="mt-3 flex gap-2 rounded-xl bg-gold-400/10 p-3 text-xs leading-relaxed text-ink-2 ring-1 ring-gold-400/30">
              <Info className="mt-0.5 size-4 shrink-0 text-gold-600 dark:text-gold-300" />
              <span>
                No tópico vai só um aviso com nickname, ordem, tipo e tema, para registrar a ordem. <strong>Não coloque nada sigiloso no tema.</strong>
              </span>
            </p>
          )}
        </div>
      )}
    </div>
  );
}
