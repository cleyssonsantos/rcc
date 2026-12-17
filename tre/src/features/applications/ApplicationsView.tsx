import { useDeferredValue, useMemo, useState } from 'react';
import { CalendarRange, ClipboardCheck, FileSpreadsheet, Filter, History, RefreshCw, Search, Users } from 'lucide-react';
import { SHEETS } from '../../config';
import type { ViewProps } from '../../views';
import { useCachedQuery } from '../../services/cache';
import { fetchRecentRecords, fetchTrainerRecords, RECENT_KEY, RECORDS_TTL, trainerRecordsKey, type ApplicationRecord } from '../../services/applications';
import { cn } from '../../lib/cn';
import { looseText } from '../../lib/text';
import { Button, ButtonLink } from '../../components/ui/Button';
import { Input, PageHeader, Segmented, Select } from '../../components/ui/primitives';
import { ListSkeleton, LoadError, RecordsList } from './records';
import { summarize } from './stats';

type Period = 'all' | '7' | '30' | 'month';
const DAY = 86_400_000;

function inPeriod(r: ApplicationRecord, period: Period, now: number): boolean {
  if (period === 'all') return true;
  if (!r.ts) return false;
  if (period === 'month') {
    const d = new Date(r.ts);
    const n = new Date(now);
    return d.getMonth() === n.getMonth() && d.getFullYear() === n.getFullYear();
  }
  return now - r.ts <= Number(period) * DAY;
}

export default function ApplicationsView({ user, param, navigate }: ViewProps) {
  const tab = param === 'todas' ? 'all' : 'mine';
  const mine = useCachedQuery(trainerRecordsKey(user.nickname), () => fetchTrainerRecords(user.nickname), { ttl: RECORDS_TTL });
  const recent = useCachedQuery(tab === 'all' ? RECENT_KEY : null, () => fetchRecentRecords(300), { ttl: RECORDS_TTL });
  const active = tab === 'all' ? recent : mine;

  const [search, setSearch] = useState('');
  const [course, setCourse] = useState('all');
  const [period, setPeriod] = useState<Period>('all');
  const term = useDeferredValue(looseText(search));

  const filtered = useMemo(() => {
    const now = Date.now();
    return (active.data ?? []).filter(
      (r) =>
        (course === 'all' || r.course === course) &&
        inPeriod(r, period, now) &&
        (!term || looseText([r.trainer, r.place, r.comments, ...r.students.map((s) => s.name)].join(' ')).includes(term)),
    );
  }, [active.data, course, period, term]);

  const stats = useMemo(() => summarize(filtered), [filtered]);

  return (
    <div className="animate-fade-up">
      <PageHeader
        icon={<History />}
        eyebrow="Acompanhamento"
        title={tab === 'all' ? 'Aplicações da Companhia' : 'Minhas Aplicações'}
        description={tab === 'all' ? 'Os 300 registros mais recentes de todos os treinadores.' : 'Tudo o que você registrou na planilha dos Treinadores.'}
        actions={
          <>
            <Segmented
              value={tab}
              onChange={(v) => navigate('applications', v === 'all' ? 'todas' : undefined)}
              options={[
                { value: 'mine', label: <><ClipboardCheck className="size-4" /> Minhas</> },
                { value: 'all', label: <><Users className="size-4" /> Companhia</> },
              ]}
            />
            <Button variant="secondary" size="icon" onClick={() => active.refresh()} title="Atualizar" aria-label="Atualizar">
              <RefreshCw className={cn('size-4', active.refreshing && 'animate-spin')} />
            </Button>
            <ButtonLink href={SHEETS.applications.url} variant="success" icon={<FileSpreadsheet className="size-4" />}>
              Conferir planilha
            </ButtonLink>
          </>
        }
      />

      <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-5">
        {[
          { label: 'Aplicações', value: stats.applications },
          { label: 'CAS', value: stats.cas },
          { label: 'CFS', value: stats.cfs },
          { label: 'Alunos aprovados', value: stats.approved },
          { label: 'Aprovação', value: stats.students ? `${Math.round((stats.approved / stats.students) * 100)}%` : '—' },
        ].map((s) => (
          <div key={s.label} className="rounded-2xl border border-line bg-card px-4 py-3 shadow-card">
            <p className="text-[10px] font-bold tracking-[0.14em] text-ink-3 uppercase">{s.label}</p>
            <p className="font-display text-2xl font-semibold text-ink tabular-nums">{active.loading ? '…' : s.value}</p>
          </div>
        ))}
      </div>

      <div className="mb-4 grid gap-3 md:grid-cols-[minmax(0,1fr)_170px_190px]">
        <Input icon={<Search className="size-4" />} value={search} onChange={(e) => setSearch(e.target.value)} placeholder={tab === 'all' ? 'Buscar por treinador, aluno ou local…' : 'Buscar por aluno ou local…'} aria-label="Buscar registro" />
        <Select icon={<Filter className="size-4" />} value={course} onChange={(e) => setCourse(e.target.value)} aria-label="Filtrar por curso">
          <option value="all">CAS e CFS</option>
          <option value="CAS">Só CAS</option>
          <option value="CFS">Só CFS</option>
        </Select>
        <Select icon={<CalendarRange className="size-4" />} value={period} onChange={(e) => setPeriod(e.target.value as Period)} aria-label="Período">
          <option value="all">Todo o período</option>
          <option value="month">Este mês</option>
          <option value="7">Últimos 7 dias</option>
          <option value="30">Últimos 30 dias</option>
        </Select>
      </div>

      {active.loading ? (
        <ListSkeleton />
      ) : active.error ? (
        <LoadError onRetry={() => void active.refresh()} />
      ) : (
        <>
          <p className="mb-2 text-xs font-medium text-ink-3">
            {filtered.length} registro(s){filtered.length !== (active.data?.length ?? 0) && ` de ${active.data?.length ?? 0}`}
          </p>
          <RecordsList
            records={filtered}
            showTrainer={tab === 'all'}
            onStudent={(n) => navigate('consulta', n)}
            empty={tab === 'mine' && !active.data?.length ? { title: 'Nenhuma aplicação registrada ainda.', description: 'Assim que você registrar uma aplicação, ela aparece aqui.' } : { title: 'Nenhum registro encontrado.', description: 'Tente outro termo ou remova os filtros.' }}
          />
        </>
      )}
    </div>
  );
}
