import { ExternalLink, Inbox, RefreshCw } from 'lucide-react';
import { topicUrl } from '../../config';
import type { TopicLoad } from '../../hooks/useTopic';
import { cn } from '../../lib/cn';
import type { ProposalSummary, VerdictStatus } from '../../lib/proposal';
import { Skeleton } from '../../components/ui/primitives';
import { typeInfo } from './typeInfo';

const VERDICT: Record<VerdictStatus, { label: string; cls: string }> = {
  pending: { label: 'Aguardando', cls: 'bg-gold-400/15 text-gold-600 ring-gold-400/40 dark:text-gold-300' },
  approved: { label: 'Aprovado', cls: 'bg-emerald-500/12 text-emerald-700 ring-emerald-500/30 dark:text-emerald-300' },
  rejected: { label: 'Reprovado', cls: 'bg-red-500/10 text-red-700 ring-red-500/30 dark:text-red-300' },
  other: { label: '', cls: 'bg-sunken text-ink-2 ring-line' },
};

function Row({ p, mine }: { p: ProposalSummary; mine: boolean }) {
  const info = p.type ? typeInfo(p.type) : null;
  const Icon = info?.icon;
  const v = VERDICT[p.status];
  return (
    <li className={cn('flex items-start gap-3 rounded-xl px-3 py-2.5 transition', mine ? 'bg-brand-50 ring-1 ring-brand-200 dark:bg-brand-900/20 dark:ring-brand-800/60' : 'hover:bg-sunken')}>
      <span className="grid h-9 min-w-9 place-items-center rounded-lg bg-sunken px-1.5 font-display text-sm font-bold text-ink-2 tabular-nums ring-1 ring-line">{p.orderText}</span>
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1.5 truncate text-sm font-medium text-ink">
          {Icon && <Icon className="size-3.5 shrink-0 text-ink-3" />}
          <span className="truncate" title={p.theme}>
            {p.theme || '(sem tema)'}
          </span>
        </p>
        <p className="mt-0.5 truncate text-[11px] text-ink-3">
          {p.authors}
          {mine && <span className="ml-1.5 font-bold text-brand-600 dark:text-brand-400">· sua</span>}
        </p>
      </div>
      <span className={cn('mt-0.5 shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ring-1 ring-inset', v.cls)} title={p.verdict}>
        {v.label || p.verdict.slice(0, 18)}
      </span>
    </li>
  );
}

/** Últimas propostas do tópico, com o veredito de cada uma. */
export function RecentProposals({ topic, nick, onRefresh }: { topic: TopicLoad; nick: string; onRefresh: () => void }) {
  if (topic.status === 'unconfigured') return null;
  const me = nick.toLowerCase();
  return (
    <div className="rounded-2xl border border-line bg-card p-4 shadow-card">
      <div className="flex items-center justify-between">
        <p className="text-[11px] font-bold tracking-[0.14em] text-ink-3 uppercase">Últimas propostas</p>
        <button
          onClick={onRefresh}
          disabled={topic.status === 'loading'}
          className="grid size-7 place-items-center rounded-lg text-ink-3 transition hover:bg-sunken hover:text-ink disabled:opacity-50"
          aria-label="Atualizar"
          title="Atualizar"
        >
          <RefreshCw className={cn('size-3.5', topic.status === 'loading' && 'animate-spin')} />
        </button>
      </div>
      <div className="mt-2">
        {topic.status === 'loading' && (
          <div className="space-y-2">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-12" />
            ))}
          </div>
        )}
        {topic.status === 'error' && <p className="py-3 text-sm text-ink-3">{topic.message}</p>}
        {topic.status === 'ok' && topic.data.proposals.length === 0 && (
          <p className="flex items-center gap-2 py-3 text-sm text-ink-3">
            <Inbox className="size-4" /> Nenhuma proposta encontrada nas últimas páginas.
          </p>
        )}
        {topic.status === 'ok' && topic.data.proposals.length > 0 && (
          <ul className="-mx-1 space-y-1">
            {topic.data.proposals.map((p) => (
              <Row key={p.order} p={p} mine={p.authors.toLowerCase().split(/\s*\/\s*/).includes(me)} />
            ))}
          </ul>
        )}
      </div>
      <a href={topicUrl()} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline dark:text-brand-300">
        Ver todas no tópico <ExternalLink className="size-3" />
      </a>
    </div>
  );
}
