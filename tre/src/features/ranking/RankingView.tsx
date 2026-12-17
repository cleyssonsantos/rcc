import { useMemo, useState } from 'react';
import { Crown, FileSpreadsheet, Medal, RefreshCw, Trophy } from 'lucide-react';
import { habboBody, SHEETS } from '../../config';
import type { ViewProps } from '../../views';
import { useCachedQuery } from '../../services/cache';
import { fetchRanking, RANKING_KEY, RECORDS_TTL } from '../../services/applications';
import { cn } from '../../lib/cn';
import { sameNick } from '../../lib/text';
import { Button, ButtonLink } from '../../components/ui/Button';
import { Avatar, Card, EmptyState, PageHeader, Skeleton } from '../../components/ui/primitives';
import { LoadError } from '../applications/records';
import { sortRanking } from '../applications/stats';

const PODIUM = [
  { place: 2, height: 'h-24', ring: 'ring-slate-300', label: 'text-slate-300', icon: Medal },
  { place: 1, height: 'h-32', ring: 'ring-gold-400', label: 'text-gold-400', icon: Crown },
  { place: 3, height: 'h-16', ring: 'ring-amber-700', label: 'text-amber-600', icon: Medal },
] as const;

function Figure({ nick }: { nick: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) return <Avatar nick={nick} size={64} />;
  return <img src={habboBody(nick)} alt={nick} loading="lazy" className="h-[110px] w-auto drop-shadow-[0_8px_10px_rgba(0,0,0,0.45)]" onError={() => setFailed(true)} />;
}

export default function RankingView({ user }: ViewProps) {
  const ranking = useCachedQuery(RANKING_KEY, fetchRanking, { ttl: RECORDS_TTL });
  const sorted = useMemo(() => sortRanking(ranking.data ?? []), [ranking.data]);
  const myIndex = sorted.findIndex((e) => sameNick(e.oficial, user.nickname));
  const top = sorted.slice(0, 3);

  return (
    <div className="animate-fade-up">
      <PageHeader
        icon={<Trophy />}
        eyebrow="Acompanhamento"
        title="Ranking"
        description="Classificação dos treinadores pela pontuação das aplicações."
        actions={
          <>
            <Button variant="secondary" size="icon" onClick={() => ranking.refresh()} title="Atualizar" aria-label="Atualizar">
              <RefreshCw className={cn('size-4', ranking.refreshing && 'animate-spin')} />
            </Button>
            <ButtonLink href={SHEETS.applications.url} variant="success" icon={<FileSpreadsheet className="size-4" />}>
              Conferir planilha
            </ButtonLink>
          </>
        }
      />

      {ranking.loading ? (
        <div className="space-y-4">
          <Skeleton className="h-64 rounded-3xl" />
          <Skeleton className="h-80 rounded-2xl" />
        </div>
      ) : ranking.error ? (
        <LoadError onRetry={() => void ranking.refresh()} message="Não foi possível consultar o ranking. Tente novamente." />
      ) : sorted.length === 0 ? (
        <EmptyState icon={<Trophy className="size-6" />} title="Ainda não há treinadores com registros neste ranking." className="bg-card/50" />
      ) : (
        <div className="space-y-6">
          {/* Pódio */}
          <div className="military-grid relative overflow-hidden rounded-3xl bg-carbon-900 px-4 pt-8 shadow-lift">
            <div className="absolute inset-0 bg-gradient-to-b from-brand-800/50 via-carbon-900/30 to-carbon-950" />
            <div className="relative mx-auto flex max-w-2xl items-end justify-center gap-3 md:gap-6">
              {PODIUM.map(({ place, height, ring, label, icon: Icon }) => {
                const e = top[place - 1];
                if (!e) return <div key={place} className="w-1/3" />;
                const me = sameNick(e.oficial, user.nickname);
                return (
                  <div key={place} className="flex w-1/3 max-w-[200px] flex-col items-center">
                    <Figure nick={e.oficial} />
                    <p className={cn('mt-1 max-w-full truncate text-center text-sm font-semibold text-white', me && 'text-gold-300')}>
                      {e.oficial}
                      {me && ' (eu)'}
                    </p>
                    <p className="text-xs text-white/60 tabular-nums">{e.pontuacao} pts</p>
                    <div className={cn('mt-2 flex w-full flex-col items-center justify-start gap-1 rounded-t-2xl bg-white/[0.07] pt-3 ring-1 ring-inset', height, ring)}>
                      <Icon className={cn('size-5', label)} />
                      <span className={cn('font-display text-2xl font-bold', label)}>{place}º</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {myIndex >= 0 && (
            <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-brand-200 bg-brand-50 px-5 py-4 dark:border-brand-900 dark:bg-brand-950/40">
              <Avatar nick={user.nickname} size={44} />
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-bold tracking-[0.14em] text-brand-700 uppercase dark:text-brand-300">Sua posição</p>
                <p className="font-display text-xl font-semibold text-ink">
                  {myIndex + 1}º de {sorted.length}
                </p>
              </div>
              <div className="flex gap-6 text-center">
                {(['cas', 'cfs', 'total', 'pontuacao'] as const).map((k) => (
                  <div key={k}>
                    <p className="font-display text-lg font-semibold text-ink tabular-nums">{sorted[myIndex][k]}</p>
                    <p className="text-[10px] font-bold tracking-wider text-ink-3 uppercase">{k === 'pontuacao' ? 'Pontos' : k}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-line bg-sunken/70 text-[11px] font-bold tracking-[0.14em] text-ink-3 uppercase">
                    <th className="w-16 px-5 py-3.5 text-center">#</th>
                    <th className="px-5 py-3.5">Treinador(a)</th>
                    <th className="px-5 py-3.5 text-right">CAS</th>
                    <th className="px-5 py-3.5 text-right">CFS</th>
                    <th className="px-5 py-3.5 text-right">Total</th>
                    <th className="px-5 py-3.5 text-right">Pontos</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {sorted.map((e, i) => {
                    const me = sameNick(e.oficial, user.nickname);
                    return (
                      <tr key={e.oficial} className={cn('transition-colors', me ? 'bg-brand-50 dark:bg-brand-900/25' : 'hover:bg-sunken/60')}>
                        <td className="px-5 py-3 text-center font-display text-base font-semibold text-ink-3">{i + 1}</td>
                        <td className="px-5 py-3">
                          <span className="flex items-center gap-3">
                            <Avatar nick={e.oficial} size={34} />
                            <span className={cn('font-semibold', me ? 'text-brand-800 dark:text-brand-200' : 'text-ink')}>{e.oficial}</span>
                            {me && <span className="rounded-md bg-brand-600/15 px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-brand-700 uppercase select-none dark:text-brand-300">(eu)</span>}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-right text-ink-2 tabular-nums">{e.cas}</td>
                        <td className="px-5 py-3 text-right text-ink-2 tabular-nums">{e.cfs}</td>
                        <td className="px-5 py-3 text-right text-ink-2 tabular-nums">{e.total}</td>
                        <td className="px-5 py-3 text-right font-display text-base font-semibold text-ink tabular-nums">{e.pontuacao}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
