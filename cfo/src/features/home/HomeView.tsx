import { useMemo, type ReactNode } from 'react';
import { ArrowRight, CalendarCheck, ClipboardPen, GraduationCap, Medal, Users } from 'lucide-react';
import type { ViewProps } from '../../views';
import { NAV_ITEMS, type ViewId } from '../../nav';
import { useCachedQuery } from '../../services/cache';
import { fetchHistory, fetchRanking, HISTORY_TTL } from '../../services/sheets';
import { greeting, parseSheetDate, formatShortDate } from '../../lib/dates';
import { cn } from '../../lib/cn';
import { Button } from '../../components/ui/Button';
import { Badge, Card, CardHeader, EmptyState, Skeleton } from '../../components/ui/primitives';
import { Slideshow } from './Slideshow';
import { NoticeBoard } from './NoticeBoard';
import { computeProfessorStats } from './stats';

const QUICK: ViewId[] = ['classes', 'reports', 'consulta', 'correction', 'history', 'manual_prof'];

export default function HomeView({ user, navigate }: ViewProps) {
  const history = useCachedQuery('history', fetchHistory, { ttl: HISTORY_TTL });
  const ranking = useCachedQuery('ranking', fetchRanking, { ttl: HISTORY_TTL });
  const stats = useMemo(() => (history.data ? computeProfessorStats(history.data, ranking.data, user.nickname) : null), [history.data, ranking.data, user.nickname]);
  const today = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: '2-digit', month: 'long', timeZone: 'America/Sao_Paulo' }).format(new Date());

  return (
    <div className="animate-fade-up space-y-6">
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Slideshow>
            <div className="max-w-xl">
              <p className="text-xs font-semibold tracking-[0.18em] text-gold-300 uppercase first-letter:uppercase">{today}</p>
              <h1 className="mt-1 font-display text-3xl font-semibold tracking-wide text-white uppercase md:text-[2.6rem] md:leading-[1.05]">
                {greeting()}, {user.nickname}
              </h1>
              <p className="mt-2 text-sm text-white/70">Bem-vindo(a) à Central de Aplicação do CFO. Tudo o que você precisa para aplicar, registrar e acompanhar as aulas.</p>
              <div className="mt-5 flex flex-wrap gap-2">
                <Button variant="gold" icon={<GraduationCap className="size-4" />} onClick={() => navigate('classes')}>
                  Aplicar aula
                </Button>
                <Button variant="secondary" className="border-white/15 bg-white/10 text-white backdrop-blur hover:border-white/25 hover:bg-white/15 hover:text-white" icon={<ClipboardPen className="size-4" />} onClick={() => navigate('reports')}>
                  Postar resultado
                </Button>
              </div>
            </div>
          </Slideshow>
        </div>
        <NoticeBoard />
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard icon={<CalendarCheck className="size-5" />} label="Aulas no mês" value={stats?.lessonsThisMonth} hint="postadas por você" loading={history.loading} />
        <StatCard icon={<Users className="size-5" />} label="Alunos no mês" value={stats?.studentsThisMonth} hint="registros na planilha" loading={history.loading} />
        <StatCard icon={<GraduationCap className="size-5" />} label="Total de aulas" value={stats?.totalLessons} hint="em todo o histórico" loading={history.loading} />
        <StatCard
          icon={<Medal className="size-5" />}
          label="Ranking"
          value={stats?.rank ? `#${stats.rank}` : '—'}
          hint={stats?.rank ? `de ${stats.rankTotal} professores` : 'fora do ranking atual'}
          loading={history.loading || ranking.loading}
          highlight
          onClick={() => navigate('history', 'ranking')}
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
                    {item.art ? <img src={item.art} alt="" className="size-7 object-contain" /> : <Icon className="size-5 text-brand-700 dark:text-brand-400" />}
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
        </section>

        <Card className="lg:col-span-2">
          <CardHeader
            icon={<CalendarCheck className="size-[18px]" />}
            title="Suas últimas aulas"
            subtitle="Registros recentes no histórico"
            action={
              <Button size="sm" variant="ghost" onClick={() => navigate('history')}>
                Ver tudo
              </Button>
            }
          />
          <div className="p-3">
            {history.loading ? (
              <div className="space-y-2 p-2">
                {[0, 1, 2].map((i) => (
                  <Skeleton key={i} className="h-12" />
                ))}
              </div>
            ) : !stats || stats.recent.length === 0 ? (
              <EmptyState title="Nenhuma aula ainda" description="Quando você postar resultados, eles aparecem aqui." className="border-0 py-10" />
            ) : (
              <ul className="divide-y divide-line">
                {stats.recent.map((h, i) => {
                  const approved = h.verdict.toLowerCase().includes('aprovado');
                  const d = parseSheetDate(h.endTime);
                  return (
                    <li key={i} className="flex items-center gap-3 px-2 py-2.5">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-ink">{h.className}</p>
                        <p className="truncate text-xs text-ink-3">
                          <button className="font-medium text-brand-700 hover:underline dark:text-brand-400" onClick={() => navigate('consulta', h.students.split('/')[0].trim())}>
                            {h.students}
                          </button>{' '}
                          · {d ? formatShortDate(d) : h.endTime}
                        </p>
                      </div>
                      <Badge tone={approved ? 'success' : 'danger'}>{h.verdict || '—'}</Badge>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </Card>
      </div>
    </div>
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
        <span className="text-[11px] font-bold tracking-[0.14em] text-ink-3 uppercase">{label}</span>
        <span className={cn('grid size-9 place-items-center rounded-xl', highlight ? 'bg-gold-400/20 text-gold-600 dark:text-gold-300' : 'bg-brand-50 text-brand-700 dark:bg-brand-900/30 dark:text-brand-300')}>{icon}</span>
      </div>
      {loading ? <Skeleton className="mt-3 h-8 w-16" /> : <p className="mt-2 font-display text-3xl font-semibold text-ink">{value ?? 0}</p>}
      <p className="mt-0.5 text-xs text-ink-3">{hint}</p>
    </Comp>
  );
}
