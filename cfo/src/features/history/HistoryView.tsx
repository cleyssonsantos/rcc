import { useDeferredValue, useMemo, useState } from 'react';
import { ArrowDownUp, CalendarDays, CircleCheck, CircleX, Clock, FileSpreadsheet, Filter, History, RefreshCw, Search, Trophy, UserRound } from 'lucide-react';
import { ART, HISTORY_SHEET_URL } from '../../config';
import type { ViewProps } from '../../views';
import { useCachedQuery } from '../../services/cache';
import { fetchHistory, fetchRanking, HISTORY_TTL, type HistoryEntry, type Ranking } from '../../services/sheets';
import { parseSheetDate } from '../../lib/dates';
import { sameNick, splitNicks } from '../../lib/text';
import { cn } from '../../lib/cn';
import { Button } from '../../components/ui/Button';
import { Card, EmptyState, Input, PageHeader, Segmented, Select, Skeleton } from '../../components/ui/primitives';

const PAGE = 40;

export default function HistoryView({ user, param, navigate }: ViewProps) {
  const tab = param === 'ranking' ? 'ranking' : 'history';
  const history = useCachedQuery('history', fetchHistory, { ttl: HISTORY_TTL });
  const ranking = useCachedQuery('ranking', fetchRanking, { ttl: HISTORY_TTL });
  const active = tab === 'ranking' ? ranking : history;

  return (
    <div className="animate-fade-up">
      <PageHeader
        art={tab === 'ranking' ? ART.trophy : ART.history}
        eyebrow="Acompanhamento"
        title={tab === 'ranking' ? 'Ranking de Aulas' : 'Relatório de Aulas'}
        description={tab === 'ranking' ? 'Desempenho dos professores no período.' : 'Todas as aulas e atividades postadas na planilha.'}
        actions={
          <>
            <Segmented
              value={tab}
              onChange={(v) => navigate('history', v === 'ranking' ? 'ranking' : undefined)}
              options={[
                { value: 'history', label: <><History className="size-4" /> Histórico</> },
                { value: 'ranking', label: <><Trophy className="size-4" /> Ranking</> },
              ]}
            />
            <Button variant="secondary" size="icon" onClick={() => active.refresh()} title="Atualizar" aria-label="Atualizar">
              <RefreshCw className={cn('size-4', active.refreshing && 'animate-spin')} />
            </Button>
            <a href={HISTORY_SHEET_URL} target="_blank" rel="noreferrer" className="inline-flex h-11 items-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700">
              <FileSpreadsheet className="size-4" /> Conferir Planilha
            </a>
          </>
        }
      />
      {tab === 'ranking' ? (
        <RankingTable data={ranking.data} loading={ranking.loading} error={ranking.error} nick={user.nickname} onRetry={ranking.refresh} />
      ) : (
        <HistoryTable data={history.data} loading={history.loading} error={history.error} nick={user.nickname} onRetry={history.refresh} onStudent={(n) => navigate('consulta', n)} />
      )}
    </div>
  );
}

function HistoryTable({ data, loading, error, nick, onRetry, onStudent }: { data?: HistoryEntry[]; loading: boolean; error: unknown; nick: string; onRetry: () => void; onStudent: (nick: string) => void }) {
  const [search, setSearch] = useState('');
  const [type, setType] = useState('all');
  const [sort, setSort] = useState<'newest' | 'oldest'>('newest');
  const [mine, setMine] = useState(false);
  const [limit, setLimit] = useState(PAGE);
  const term = useDeferredValue(search.trim().toLowerCase());

  const entries = useMemo(() => (data ?? []).map((e) => ({ ...e, ts: parseSheetDate(e.endTime)?.getTime() ?? 0 })), [data]);
  const classTypes = useMemo(() => [...new Set(entries.map((e) => e.className))].sort(), [entries]);
  const filtered = useMemo(
    () =>
      entries
        .filter(
          (e) =>
            (type === 'all' || e.className === type) &&
            (!mine || sameNick(e.professor, nick)) &&
            (!term || e.professor.toLowerCase().includes(term) || e.students.toLowerCase().includes(term) || e.className.toLowerCase().includes(term)),
        )
        .sort((a, b) => (sort === 'newest' ? b.ts - a.ts : a.ts - b.ts)),
    [entries, type, mine, nick, term, sort],
  );
  const visible = filtered.slice(0, limit);
  const resetLimit = () => setLimit(PAGE);

  if (loading) return <TableSkeleton />;
  if (error) return <LoadError onRetry={onRetry} />;

  return (
    <div className="space-y-4">
      <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_220px_170px_auto]">
        <Input icon={<Search className="size-4" />} value={search} onChange={(e) => (setSearch(e.target.value), resetLimit())} placeholder="Buscar por professor, aluno ou aula..." aria-label="Buscar registro" />
        <Select icon={<Filter className="size-4" />} value={type} onChange={(e) => (setType(e.target.value), resetLimit())} aria-label="Filtrar por aula">
          <option value="all">Todas as Aulas</option>
          {classTypes.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </Select>
        <Select icon={<ArrowDownUp className="size-4" />} value={sort} onChange={(e) => setSort(e.target.value as 'newest' | 'oldest')} aria-label="Ordenar">
          <option value="newest">Mais recentes</option>
          <option value="oldest">Mais antigas</option>
        </Select>
        <button
          onClick={() => (setMine((m) => !m), resetLimit())}
          aria-pressed={mine}
          className={cn('inline-flex h-11 items-center justify-center gap-2 rounded-xl border px-4 text-sm font-semibold transition', mine ? 'border-brand-600 bg-brand-700 text-white' : 'border-line bg-card text-ink-2 hover:border-line-strong')}
        >
          <UserRound className="size-4" /> Minhas aulas
        </button>
      </div>

      <p className="text-xs font-medium text-ink-3">
        {filtered.length} registro(s){filtered.length !== entries.length && ` de ${entries.length}`}
      </p>

      {filtered.length === 0 ? (
        <EmptyState icon={<Search className="size-6" />} title="Nenhum registro encontrado." description="Tente outro termo ou remova os filtros." className="bg-card/50" />
      ) : (
        <Card className="overflow-hidden">
          {/* Tabela (telas médias+) */}
          <table className="hidden w-full text-left md:table">
            <thead>
              <tr className="border-b border-line bg-sunken/70 text-[11px] font-bold tracking-[0.14em] text-ink-3 uppercase">
                <th className="px-5 py-3.5">Data</th>
                <th className="px-5 py-3.5">Aula</th>
                <th className="px-5 py-3.5">Professor(a)</th>
                <th className="px-5 py-3.5">Aluno(s)</th>
                <th className="px-5 py-3.5 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line text-sm">
              {visible.map((e, i) => (
                <tr key={i} className="transition-colors hover:bg-sunken/60">
                  <td className="px-5 py-3.5 text-xs whitespace-nowrap text-ink-3 tabular-nums">
                    <div className="flex items-center gap-1.5" title="Término">
                      <CalendarDays className="size-3.5 text-brand-600 dark:text-brand-400" /> {e.endTime}
                    </div>
                    {e.startTime && e.startTime !== '-' && (
                      <div className="mt-1 flex items-center gap-1.5 opacity-75" title="Início">
                        <Clock className="size-3.5" /> {e.startTime}
                      </div>
                    )}
                  </td>
                  <td className="px-5 py-3.5 text-xs font-semibold text-ink-2">{e.className}</td>
                  <td className="px-5 py-3.5">
                    <span className={cn('text-xs font-semibold', sameNick(e.professor, nick) ? 'text-brand-700 dark:text-brand-400' : 'text-ink-2')}>{e.professor}</span>
                  </td>
                  <td className="max-w-[240px] px-5 py-3.5">
                    <StudentLinks value={e.students} onStudent={onStudent} />
                  </td>
                  <td className="px-5 py-3.5 text-center">
                    <VerdictBadge verdict={e.verdict} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Cartões (celular) */}
          <ul className="divide-y divide-line md:hidden">
            {visible.map((e, i) => (
              <li key={i} className="space-y-2 p-4">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm font-semibold text-ink">{e.className}</p>
                  <VerdictBadge verdict={e.verdict} />
                </div>
                <StudentLinks value={e.students} onStudent={onStudent} />
                <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-3">
                  <span className="flex items-center gap-1">
                    <CalendarDays className="size-3.5" /> {e.endTime}
                  </span>
                  <span>por {e.professor}</span>
                </p>
              </li>
            ))}
          </ul>

          {filtered.length > limit && (
            <div className="border-t border-line p-3 text-center">
              <Button variant="ghost" size="sm" onClick={() => setLimit((l) => l + PAGE)}>
                Mostrar mais ({filtered.length - limit} restantes)
              </Button>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}

function StudentLinks({ value, onStudent }: { value: string; onStudent: (nick: string) => void }) {
  const nicks = splitNicks(value);
  if (nicks.length === 0) return <span className="text-ink-3">—</span>;
  return (
    <span className="flex flex-wrap gap-x-2 gap-y-1">
      {nicks.map((n, i) => (
        <button key={i} onClick={() => onStudent(n)} className="text-xs font-semibold text-ink underline decoration-line-strong decoration-dotted underline-offset-4 transition hover:text-brand-700 hover:decoration-brand-500 dark:hover:text-brand-400" title={`Consultar aulas de ${n}`}>
          {n}
        </button>
      ))}
    </span>
  );
}

function VerdictBadge({ verdict }: { verdict: string }) {
  const v = verdict.toLowerCase();
  const approved = v.includes('aprovado');
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold tracking-wider whitespace-nowrap uppercase ring-1 ring-inset',
        approved ? 'bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-900/25 dark:text-emerald-300 dark:ring-emerald-800/60' : 'bg-red-50 text-red-700 ring-red-200 dark:bg-red-900/25 dark:text-red-300 dark:ring-red-800/60',
      )}
    >
      {approved ? <CircleCheck className="size-3" /> : <CircleX className="size-3" />}
      {verdict || '—'}
    </span>
  );
}

function RankingTable({ data, loading, error, nick, onRetry }: { data?: Ranking; loading: boolean; error: unknown; nick: string; onRetry: () => void }) {
  if (loading) return <TableSkeleton />;
  if (error) return <LoadError onRetry={onRetry} />;
  if (!data || data.data.length === 0) return <EmptyState icon={<Trophy className="size-6" />} title="Nenhum dado de ranking disponível." className="bg-card/50" />;

  return (
    <Card className="overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-line bg-sunken/70 text-[11px] font-bold tracking-[0.14em] text-ink-3 uppercase">
              {data.headers.map((h, i) => (
                <th key={i} className="px-5 py-3.5 whitespace-nowrap">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {data.data.map((row, i) => {
              const me = row.some((c) => sameNick(c, nick));
              return (
                <tr key={i} className={cn('transition-colors', me ? 'bg-brand-50 dark:bg-brand-900/25' : 'hover:bg-sunken/60')}>
                  {row.map((cell, j) => (
                    <td key={j} className={cn('px-5 py-3.5 font-medium', me ? 'text-brand-800 dark:text-brand-200' : 'text-ink-2')}>
                      <span className="flex items-center gap-2">
                        {cell}
                        {sameNick(cell, nick) && <span className="rounded-md bg-brand-600/15 px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-brand-700 uppercase select-none dark:text-brand-300">(eu)</span>}
                      </span>
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function TableSkeleton() {
  return (
    <Card className="space-y-3 p-5">
      <Skeleton className="h-10" />
      {Array.from({ length: 8 }, (_, i) => (
        <Skeleton key={i} className="h-12" />
      ))}
    </Card>
  );
}

function LoadError({ onRetry }: { onRetry: () => void }) {
  return (
    <EmptyState
      icon={<CircleX className="size-6" />}
      title="Não foi possível carregar"
      description="A planilha não respondeu. Verifique a conexão e tente de novo."
      action={
        <Button variant="secondary" icon={<RefreshCw className="size-4" />} onClick={onRetry}>
          Tentar novamente
        </Button>
      }
    />
  );
}
