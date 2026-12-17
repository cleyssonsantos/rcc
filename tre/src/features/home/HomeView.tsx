import { useMemo, useState, type ReactNode } from 'react';
import { ArrowRight, BookOpenText, CalendarCheck, ClipboardCheck, Clock4, FilePenLine, Laptop, Medal, TriangleAlert, UserCheck, ClipboardList } from 'lucide-react';
import { APP, LOGO_URL } from '../../config';
import type { ViewProps } from '../../views';
import { NAV_ITEMS, type ViewId } from '../../nav';
import { useCachedQuery } from '../../services/cache';
import { fetchRanking, fetchTrainerRecords, RANKING_KEY, RECORDS_TTL, trainerRecordsKey } from '../../services/applications';
import { formatShortDate, greeting } from '../../lib/dates';
import { cn } from '../../lib/cn';
import { sameNick } from '../../lib/text';
import { Button } from '../../components/ui/Button';
import { Card, CardHeader, EmptyState, Skeleton } from '../../components/ui/primitives';
import { CourseBadge, ResultBadge } from '../applications/records';
import { dailyCounts, sortRanking, summarize, thisMonth } from '../applications/stats';
import { useDraft } from '../register/draft';
import { useSubmission } from '../register/submission';

const QUICK: ViewId[] = ['classes', 'register', 'rectification', 'consulta', 'applications', 'ranking'];

export default function HomeView({ user, navigate }: ViewProps) {
  const records = useCachedQuery(trainerRecordsKey(user.nickname), () => fetchTrainerRecords(user.nickname), { ttl: RECORDS_TTL });
  const ranking = useCachedQuery(RANKING_KEY, fetchRanking, { ttl: RECORDS_TTL });
  const { draft, data } = useDraft();
  const submission = useSubmission();

  const all = useMemo(() => records.data ?? [], [records.data]);
  const month = useMemo(() => summarize(thisMonth(all)), [all]);
  const days = useMemo(() => dailyCounts(all, 14), [all]);
  const rank = useMemo(() => {
    const sorted = sortRanking(ranking.data ?? []);
    const i = sorted.findIndex((e) => sameNick(e.oficial, user.nickname));
    return i < 0 ? null : { pos: i + 1, of: sorted.length, points: sorted[i].pontuacao };
  }, [ranking.data, user.nickname]);
  const today = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: '2-digit', month: 'long', timeZone: 'America/Sao_Paulo' }).format(new Date());
  const draftActive = submission.phase === 'idle' && (data.students.length > 0 || !!draft.origin);

  return (
    <div className="animate-fade-up space-y-6">
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Boas-vindas */}
        <section className="military-grid relative overflow-hidden rounded-3xl bg-carbon-900 p-6 shadow-lift md:p-8 lg:col-span-2">
          <div className="absolute inset-0 bg-gradient-to-br from-brand-700/70 via-carbon-900/50 to-carbon-950" />
          <img src={LOGO_URL} alt="" className="pointer-events-none absolute -right-8 -bottom-10 w-64 opacity-[0.12] md:w-80" />
          <div className="relative max-w-xl">
            <p className="text-xs font-semibold tracking-[0.18em] text-gold-300 uppercase">{today}</p>
            <h1 className="mt-1 font-display text-3xl font-semibold tracking-wide text-white uppercase md:text-[2.6rem] md:leading-[1.05]">
              {greeting()}, {user.nickname}
            </h1>
            <p className="mt-2 text-sm text-white/75">
              Bem-vindo(a) à {APP.name} da {APP.org}. Roteiros do CAS e do CFS, registro na planilha e acompanhamento em um só lugar.
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              <Button variant="gold" icon={<BookOpenText className="size-4" />} onClick={() => navigate('classes')}>
                Aplicar aula
              </Button>
              <Button
                variant="secondary"
                className="border-white/15 bg-white/10 text-white backdrop-blur hover:border-white/25 hover:bg-white/15 hover:text-white"
                icon={<ClipboardCheck className="size-4" />}
                onClick={() => navigate('register')}
              >
                Registrar aplicação
              </Button>
            </div>
          </div>
        </section>

        <ActivityCard days={days} loading={records.loading} />
      </div>

      {submission.phase === 'uncertain' ? (
        <Banner tone="warning" icon={<TriangleAlert className="size-5" />} text="Há um registro aguardando confirmação na planilha. Confira antes de enviar outro." action="Conferir" onClick={() => navigate('register')} />
      ) : draftActive ? (
        <Banner
          tone="brand"
          icon={<ClipboardList className="size-5" />}
          text={`Registro em andamento: ${data.course}${data.students.length ? ` · ${data.students.join(' / ')}` : ''}.`}
          action="Continuar"
          onClick={() => navigate('register')}
        />
      ) : null}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard icon={<CalendarCheck className="size-5" />} label="Aplicações no mês" value={month.applications} hint={`${month.cas} CAS · ${month.cfs} CFS`} loading={records.loading} />
        <StatCard icon={<UserCheck className="size-5" />} label="Aprovados no mês" value={month.approved} hint={month.students ? `${Math.round((month.approved / month.students) * 100)}% dos alunos avaliados` : 'nenhum aluno avaliado'} loading={records.loading} />
        <StatCard icon={<ClipboardCheck className="size-5" />} label="Total de aplicações" value={all.length} hint="em toda a planilha" loading={records.loading} onClick={() => navigate('applications')} />
        <StatCard
          icon={<Medal className="size-5" />}
          label="Ranking"
          value={rank ? `#${rank.pos}` : '—'}
          hint={rank ? `de ${rank.of} · ${rank.points} pontos` : 'fora do ranking atual'}
          loading={ranking.loading}
          highlight
          onClick={() => navigate('ranking')}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <section className="lg:col-span-3">
          <h2 className="mb-3 text-[11px] font-bold tracking-[0.18em] text-ink-3 uppercase">Acesso rápido</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {QUICK.map((id) => {
              const item = NAV_ITEMS[id];
              const Icon = item.icon;
              return (
                <button
                  key={id}
                  onClick={() => navigate(id)}
                  className="group relative flex flex-col items-start gap-3 overflow-hidden rounded-2xl border border-line bg-card p-4 text-left shadow-card transition hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-lift dark:hover:border-brand-800"
                >
                  <div className="grid size-11 place-items-center rounded-xl bg-sunken ring-1 ring-line transition group-hover:bg-brand-50 dark:group-hover:bg-brand-900/30">
                    <Icon className="size-5 text-brand-700 dark:text-brand-400" />
                  </div>
                  <div>
                    <p className="font-display text-[15px] font-semibold tracking-wide text-ink uppercase">{item.label}</p>
                    <p className="mt-0.5 text-xs text-ink-3">{item.description}</p>
                  </div>
                  <ArrowRight className="absolute top-4 right-4 size-4 text-ink-3 opacity-0 transition group-hover:translate-x-0.5 group-hover:opacity-100" />
                </button>
              );
            })}
          </div>

          <h2 className="mt-6 mb-3 text-[11px] font-bold tracking-[0.18em] text-ink-3 uppercase">Lembretes</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            <Reminder icon={<Clock4 className="size-4" />} title="20 minutos" text="Prazo para postar o treinamento no fórum e no System após a aplicação." />
            <Reminder icon={<Laptop className="size-4" />} title="System" text="Alunos aprovados também precisam ser registrados no RCCSystem." />
            <Reminder icon={<FilePenLine className="size-4" />} title="48 horas" text="Prazo para pedir a retificação de um registro com erro." onClick={() => navigate('rectification')} />
          </div>
        </section>

        <Card className="lg:col-span-2">
          <CardHeader
            icon={<CalendarCheck className="size-[18px]" />}
            title="Suas últimas aplicações"
            subtitle="Registros recentes na planilha"
            action={
              <Button size="sm" variant="ghost" onClick={() => navigate('applications')}>
                Ver tudo
              </Button>
            }
          />
          <div className="p-3">
            {records.loading ? (
              <div className="space-y-2 p-2">
                {[0, 1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-12" />
                ))}
              </div>
            ) : records.error ? (
              <EmptyState title="Não foi possível consultar a planilha" description="Tente de novo em instantes." className="border-0 py-10" />
            ) : all.length === 0 ? (
              <EmptyState title="Nenhuma aplicação ainda" description="Quando você registrar uma aplicação, ela aparece aqui." className="border-0 py-10" />
            ) : (
              <ul className="divide-y divide-line">
                {all.slice(0, 6).map((r, i) => (
                  <li key={`${r.postedAt}-${i}`} className="flex items-start gap-3 px-2 py-2.5">
                    <CourseBadge course={r.course} />
                    <div className="min-w-0 flex-1 space-y-1">
                      {r.students.map((s, j) => (
                        <div key={j} className="flex items-center justify-between gap-2">
                          <button className="truncate text-sm font-semibold text-ink hover:text-brand-700 dark:hover:text-brand-400" onClick={() => navigate('consulta', s.name)}>
                            {s.name}
                          </button>
                          <ResultBadge result={s.result} />
                        </div>
                      ))}
                      <p className="text-[11px] text-ink-3">
                        {formatShortDate(r.postedAt)} · {r.place}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}

const DAY_FMT = new Intl.DateTimeFormat('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' });

/** Aplicações por dia (14 dias): uma série, barras finas apoiadas na base, tooltip no hover. */
function ActivityCard({ days, loading }: { days: { day: Date; count: number }[]; loading: boolean }) {
  const [hover, setHover] = useState<number | null>(null);
  const total = days.reduce((s, d) => s + d.count, 0);
  const max = Math.max(1, ...days.map((d) => d.count));
  const active = hover ?? days.length - 1;

  return (
    <Card className="flex flex-col p-5">
      <p className="text-[11px] font-bold tracking-[0.16em] text-ink-3 uppercase">Últimos 14 dias</p>
      <div className="mt-1 flex items-baseline gap-2">
        <span className="font-display text-4xl font-semibold text-ink tabular-nums">{loading ? '…' : total}</span>
        <span className="text-sm text-ink-3">aplicação(ões)</span>
      </div>
      {loading ? (
        <Skeleton className="mt-4 h-28 flex-1" />
      ) : (
        <>
          <div className="relative mt-4 flex min-h-28 flex-1 items-end gap-[2px] border-b border-line" role="img" aria-label={`Aplicações por dia nos últimos 14 dias: ${days.map((d) => `${DAY_FMT.format(d.day)}: ${d.count}`).join('; ')}`} onMouseLeave={() => setHover(null)}>
            {days.map((d, i) => (
              <div key={i} className="group flex h-full flex-1 items-end" onMouseEnter={() => setHover(i)}>
                <div
                  className={cn('w-full rounded-t-[4px] transition-colors', d.count ? (i === active ? 'bg-brand-700 dark:bg-brand-400' : 'bg-brand-500/70 dark:bg-brand-500/60') : 'bg-line')}
                  style={{ height: d.count ? `${Math.max(6, (d.count / max) * 100)}%` : '2px' }}
                />
              </div>
            ))}
          </div>
          <p className="mt-2 text-xs text-ink-3">
            <span className="font-semibold text-ink-2 first-letter:uppercase">{DAY_FMT.format(days[active].day)}</span>: {days[active].count} aplicação(ões)
          </p>
        </>
      )}
    </Card>
  );
}

function Banner({ tone, icon, text, action, onClick }: { tone: 'brand' | 'warning'; icon: ReactNode; text: string; action: string; onClick: () => void }) {
  return (
    <div
      className={cn(
        'flex flex-wrap items-center gap-3 rounded-2xl border px-4 py-3 text-sm',
        tone === 'warning'
          ? 'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-900/20 dark:text-amber-200'
          : 'border-brand-200 bg-brand-50 text-brand-800 dark:border-brand-900 dark:bg-brand-950/40 dark:text-brand-200',
      )}
    >
      {icon}
      <p className="min-w-0 flex-1 font-medium">{text}</p>
      <Button size="sm" variant={tone === 'warning' ? 'gold' : 'primary'} onClick={onClick}>
        {action} <ArrowRight className="size-4" />
      </Button>
    </div>
  );
}

function Reminder({ icon, title, text, onClick }: { icon: ReactNode; title: string; text: string; onClick?: () => void }) {
  const Comp = onClick ? 'button' : 'div';
  return (
    <Comp onClick={onClick} className={cn('rounded-2xl border border-line bg-card p-4 text-left shadow-card', onClick && 'transition hover:border-brand-300 dark:hover:border-brand-800')}>
      <p className="flex items-center gap-2 font-display text-sm font-semibold tracking-wide text-brand-700 uppercase dark:text-brand-400">
        {icon} {title}
      </p>
      <p className="mt-1 text-xs leading-relaxed text-ink-3">{text}</p>
    </Comp>
  );
}

function StatCard({ icon, label, value, hint, loading, highlight, onClick }: { icon: ReactNode; label: string; value: number | string | undefined; hint: string; loading?: boolean; highlight?: boolean; onClick?: () => void }) {
  const Comp = onClick ? 'button' : 'div';
  return (
    <Comp
      onClick={onClick}
      className={cn(
        'relative overflow-hidden rounded-2xl border p-4 text-left shadow-card transition md:p-5',
        highlight ? 'border-gold-400/40 bg-gradient-to-br from-gold-400/10 to-card' : 'border-line bg-card',
        onClick && 'hover:-translate-y-0.5 hover:shadow-lift',
      )}
    >
      <div className="flex items-center justify-between">
        <p className="text-[11px] font-bold tracking-[0.14em] text-ink-3 uppercase">{label}</p>
        <span className={cn('grid size-9 place-items-center rounded-xl', highlight ? 'bg-gold-400/20 text-gold-600 dark:text-gold-400' : 'bg-brand-50 text-brand-700 dark:bg-brand-900/40 dark:text-brand-300')}>{icon}</span>
      </div>
      {loading ? <Skeleton className="mt-3 h-8 w-16" /> : <p className="mt-2 font-display text-3xl font-semibold text-ink tabular-nums">{value ?? '—'}</p>}
      <p className="mt-0.5 truncate text-xs text-ink-3">{hint}</p>
    </Comp>
  );
}
