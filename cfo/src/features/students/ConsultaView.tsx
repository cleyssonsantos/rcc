import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { BookOpenCheck, CircleCheck, CircleX, ClipboardList, ExternalLink, FileSignature, History, RefreshCw, Search, TriangleAlert, X } from 'lucide-react';
import { ART, CLASSES, CONSULTA_BACKUP_URL, habboBody } from '../../config';
import type { ViewProps } from '../../views';
import { useCachedQuery } from '../../services/cache';
import { attendanceTone, evaluationTone, fetchStudentRecord, type Attendance, type Evaluation } from '../../services/firestore';
import { useStoredState } from '../../hooks/useTheme';
import { formatShortDate } from '../../lib/dates';
import { normalizeKey, splitNicks } from '../../lib/text';
import { cn } from '../../lib/cn';
import { useReportDraft } from '../report/draft';
import { Button } from '../../components/ui/Button';
import { Card, EmptyState, Input, PageHeader, Skeleton } from '../../components/ui/primitives';

const RECENT_MAX = 8;

export default function ConsultaView({ param, navigate }: ViewProps) {
  const nick = (param ?? '').trim();
  const [query, setQuery] = useState(nick);
  const [recent, setRecent] = useStoredState<string[]>('cfo_consulta_recent', []);
  useEffect(() => setQuery(nick), [nick]);

  // Guarda a busca entre as recentes (sem repetir, a mais nova primeiro).
  useEffect(() => {
    if (!nick) return;
    setRecent((list) => [nick, ...list.filter((n) => normalizeKey(n) !== normalizeKey(nick))].slice(0, RECENT_MAX));
  }, [nick, setRecent]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const value = query.trim();
    if (value) navigate('consulta', value);
  };

  return (
    <div className="animate-fade-up">
      <PageHeader art={ART.history} eyebrow="Acompanhamento" title="Consulta de Aulas" description="Histórico de aulas e avaliações de um aluno, direto da base do CFO." />

      <form onSubmit={submit} className="mb-4 flex gap-2">
        <div className="flex-1">
          <Input icon={<Search className="size-4" />} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Nick do aluno" aria-label="Nick do aluno" autoComplete="off" spellCheck={false} autoFocus={!nick} className="h-12" />
        </div>
        <Button type="submit" size="lg" icon={<Search className="size-4" />} disabled={!query.trim()}>
          Pesquisar
        </Button>
      </form>

      {recent.length > 0 && (
        <div className="mb-6 flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-bold tracking-[0.14em] text-ink-3 uppercase">Recentes</span>
          {recent.map((n) => (
            <span key={n} className={cn('group inline-flex items-center rounded-full border text-xs font-semibold transition', normalizeKey(n) === normalizeKey(nick) ? 'border-brand-500 bg-brand-50 text-brand-800 dark:bg-brand-900/30 dark:text-brand-200' : 'border-line bg-card text-ink-2 hover:border-line-strong')}>
              <button onClick={() => navigate('consulta', n)} className="py-1 pr-1 pl-3">
                {n}
              </button>
              <button onClick={() => setRecent((l) => l.filter((x) => x !== n))} className="rounded-full p-1 pr-2 text-ink-3 opacity-60 hover:text-red-600 hover:opacity-100" aria-label={`Remover ${n} das recentes`}>
                <X className="size-3" />
              </button>
            </span>
          ))}
        </div>
      )}

      {nick ? (
        <StudentResult key={normalizeKey(nick)} nick={nick} navigate={navigate} />
      ) : (
        <EmptyState
          icon={<img src={ART.studentPlaceholder} alt="" className="size-10 object-contain" />}
          title="Aguardando pesquisa"
          description={
            <>
              Digite o nick do aluno acima. Dica: a busca “Consultar aluno…” do topo funciona em qualquer tela (<kbd className="font-sans font-semibold">Ctrl</kbd> + <kbd className="font-sans font-semibold">K</kbd>).
            </>
          }
          className="bg-card/50 py-20"
        />
      )}
    </div>
  );
}

function StudentResult({ nick, navigate }: { nick: string; navigate: ViewProps['navigate'] }) {
  const key = normalizeKey(nick);
  const { data, error, loading, refresh, refreshing } = useCachedQuery(`student:${key}`, () => fetchStudentRecord(nick), { ttl: 2 * 60_000 });
  const { draft, update } = useReportDraft();

  const groups = useMemo(() => {
    const list = data?.attendances ?? [];
    const known = CLASSES.map((c) => ({ name: c.name, icon: c.icon as string | undefined, items: list.filter((a) => a.className === c.name) }));
    const names = new Set(CLASSES.map((c) => c.name as string));
    const others = list.filter((a) => !names.has(a.className));
    return others.length ? [...known, { name: 'Outros registros', icon: undefined, items: others }] : known;
  }, [data]);

  const stats = useMemo(() => {
    const list = data?.attendances ?? [];
    return {
      approved: list.filter((a) => attendanceTone(a.status) === 'approved').length,
      failed: list.filter((a) => attendanceTone(a.status) === 'failed').length,
      activities: list.filter((a) => normalizeKey(a.type) === 'atividade').length,
    };
  }, [data]);

  const postForStudent = () => {
    const current = splitNicks(draft.studentsText);
    if (!current.some((n) => normalizeKey(n) === key)) update({ studentsText: [...current, nick].join(' / ') });
    navigate('reports');
  };

  return (
    <div className="space-y-6">
      {/* Perfil */}
      <Card className="relative overflow-hidden">
        <div className="military-grid absolute inset-y-0 left-0 w-full bg-olive-950 sm:w-56">
          <div className="absolute inset-0 bg-gradient-to-br from-brand-700/40 to-olive-950/80" />
        </div>
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-stretch">
          <div className="flex items-end justify-center pt-4 sm:w-56 sm:shrink-0">
            <img src={habboBody(nick)} alt={`Avatar de ${nick}`} className="h-[110px] object-contain drop-shadow-[0_8px_16px_rgba(0,0,0,0.5)]" />
          </div>
          <div className="flex flex-1 flex-col justify-center gap-4 p-5 pt-0 sm:pt-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold tracking-[0.18em] text-ink-3 uppercase">Histórico encontrado</p>
                <h2 className="font-display text-2xl font-semibold tracking-wide text-ink uppercase md:text-3xl">{nick}</h2>
                <p className={cn('mt-0.5 text-sm font-medium', error ? 'text-red-600' : 'text-ink-3')}>
                  {loading ? 'Pesquisando...' : error ? 'Erro na consulta' : data ? `${data.attendances.length} aulas / ${data.evaluations.length} avaliações` : ''}
                </p>
              </div>
              <div className="flex gap-2">
                <Button variant="secondary" size="icon" onClick={() => refresh()} title="Atualizar" aria-label="Atualizar">
                  <RefreshCw className={cn('size-4', refreshing && 'animate-spin')} />
                </Button>
                <Button icon={<FileSignature className="size-4" />} onClick={postForStudent}>
                  Postar resultado
                </Button>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
              <Counter label="Aulas" value={data?.attendances.length} loading={loading} icon={<BookOpenCheck className="size-4" />} />
              <Counter label="Aprovado(a)" value={stats.approved} loading={loading} tone="success" icon={<CircleCheck className="size-4" />} />
              <Counter label="Reprovado(a)" value={stats.failed} loading={loading} tone="danger" icon={<CircleX className="size-4" />} />
              <Counter label="Atividades" value={stats.activities} loading={loading} icon={<ClipboardList className="size-4" />} />
            </div>
          </div>
        </div>
      </Card>

      {error ? (
        <EmptyState
          icon={<TriangleAlert className="size-6" />}
          title="Erro na consulta"
          description="A base do CFO não respondeu. Tente de novo ou consulte o backup."
          action={
            <Button variant="secondary" icon={<RefreshCw className="size-4" />} onClick={() => refresh()}>
              Tentar novamente
            </Button>
          }
        />
      ) : (
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
          <div className="grid content-start gap-4 md:grid-cols-2">
            {groups.map((g) => (
              <ClassGroup key={g.name} name={g.name} icon={g.icon} items={g.items} loading={loading} />
            ))}
          </div>
          <div className="space-y-4">
            <Evaluations items={data?.evaluations} loading={loading} />
            <div className="rounded-2xl border border-gold-400/40 bg-gold-400/10 p-4">
              <p className="flex items-center gap-2 text-sm font-bold text-gold-600 dark:text-gold-300">
                <TriangleAlert className="size-4" /> Atenção!
              </p>
              <p className="mt-1 text-sm text-ink-2">Se a aula não aparecer aqui, consulte o backup.</p>
              <a href={CONSULTA_BACKUP_URL} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:underline dark:text-brand-400">
                Acessar backup <ExternalLink className="size-3.5" />
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Counter({ label, value, loading, tone, icon }: { label: string; value?: number; loading: boolean; tone?: 'success' | 'danger'; icon: ReactNode }) {
  return (
    <div className="rounded-xl border border-line bg-sunken/60 px-3 py-2.5">
      <p className={cn('flex items-center gap-1.5 text-[10px] font-bold tracking-[0.12em] uppercase', tone === 'success' ? 'text-emerald-600 dark:text-emerald-400' : tone === 'danger' ? 'text-red-600 dark:text-red-400' : 'text-ink-3')}>
        {icon} {label}
      </p>
      {loading ? <Skeleton className="mt-1 h-7 w-10" /> : <p className="font-display text-2xl font-semibold text-ink tabular-nums">{value ?? 0}</p>}
    </div>
  );
}

function ClassGroup({ name, icon, items, loading }: { name: string; icon?: string; items: Attendance[]; loading: boolean }) {
  return (
    <Card className="flex flex-col overflow-hidden">
      <header className="flex items-center gap-3 border-b border-line px-4 py-3">
        {icon ? <img src={icon} alt="" className="size-8 object-contain" /> : <History className="size-6 text-ink-3" />}
        <h3 className="flex-1 font-display text-sm font-semibold tracking-wide text-ink uppercase">{name}</h3>
        <span className="grid min-w-7 place-items-center rounded-full bg-sunken px-2 py-0.5 text-xs font-bold text-ink-2 tabular-nums">{loading ? '…' : items.length}</span>
      </header>
      {loading ? (
        <div className="space-y-2 p-4">
          <Skeleton className="h-14" />
          <Skeleton className="h-14" />
        </div>
      ) : items.length === 0 ? (
        <p className="px-4 py-8 text-center text-sm text-ink-3">Não encontrado.</p>
      ) : (
        <ul className="no-scrollbar max-h-[360px] divide-y divide-line overflow-y-auto">
          {items.map((a, i) => {
            const tone = attendanceTone(a.status);
            const activity = normalizeKey(a.type) === 'atividade';
            return (
              <li key={i} className={cn('relative px-4 py-3 pl-5', 'before:absolute before:inset-y-2 before:left-0 before:w-1 before:rounded-r-full', tone === 'approved' ? 'before:bg-emerald-500' : tone === 'failed' ? 'before:bg-red-500' : 'before:bg-line-strong')}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <time className="text-xs font-semibold text-ink-2 tabular-nums">{formatShortDate(a.date)}</time>
                  <span className="flex flex-wrap gap-1">
                    {a.type && <span className={cn('rounded-md px-1.5 py-0.5 text-[10px] font-bold tracking-wider uppercase', activity ? 'bg-sky-500/10 text-sky-700 dark:text-sky-300' : 'bg-brand-600/10 text-brand-700 dark:text-brand-300')}>{a.type}</span>}
                    {a.status && <span className={cn('rounded-md px-1.5 py-0.5 text-[10px] font-bold tracking-wider uppercase', tone === 'approved' ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300' : 'bg-red-500/10 text-red-700 dark:text-red-300')}>{a.status}</span>}
                  </span>
                </div>
                <p className="mt-1 text-xs text-ink-3">
                  Professor: <strong className="font-semibold text-ink-2">{a.professor}</strong>
                </p>
                {a.comments && <p className="mt-1.5 rounded-lg bg-sunken px-2.5 py-1.5 text-xs leading-relaxed text-ink-2">{a.comments}</p>}
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}

function Evaluations({ items, loading }: { items?: Evaluation[]; loading: boolean }) {
  return (
    <Card className="overflow-hidden">
      <header className="flex items-center gap-3 border-b border-line px-4 py-3">
        <img src={ART.trophy} alt="" className="size-8 object-contain" />
        <h3 className="flex-1 font-display text-sm font-semibold tracking-wide text-ink uppercase">Avaliação Final</h3>
        <span className="grid min-w-7 place-items-center rounded-full bg-sunken px-2 py-0.5 text-xs font-bold text-ink-2 tabular-nums">{loading ? '…' : (items?.length ?? 0)}</span>
      </header>
      {loading ? (
        <div className="p-4">
          <Skeleton className="h-14" />
        </div>
      ) : !items || items.length === 0 ? (
        <p className="px-4 py-8 text-center text-sm text-ink-3">Nenhuma avaliação localizada para este aluno.</p>
      ) : (
        <ul className="divide-y divide-line">
          {items.map((e, i) => {
            const tone = evaluationTone(e.resultKey);
            return (
              <li key={i} className="flex items-center justify-between gap-3 px-4 py-3">
                <div>
                  <time className="text-xs font-semibold text-ink-2 tabular-nums">{formatShortDate(e.date)}</time>
                  <p className="text-xs text-ink-3">
                    Avaliador: <strong className="font-semibold text-ink-2">{e.evaluator}</strong>
                  </p>
                </div>
                <strong className={cn('rounded-lg px-2.5 py-1 text-xs font-bold uppercase', tone === 'approved' ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300' : tone === 'failed' ? 'bg-red-500/10 text-red-700 dark:text-red-300' : 'bg-sunken text-ink-2')}>{e.result}</strong>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
