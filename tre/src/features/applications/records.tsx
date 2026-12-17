// Peças compartilhadas pelas telas que listam registros da planilha
// (Minhas Aplicações, Consulta de Aluno, Início).
import { useState } from 'react';
import { CalendarDays, CircleCheck, CircleX, Clock, MapPin, MessageSquareText, Paperclip, RefreshCw, TriangleAlert, UserRoundCheck, WifiOff } from 'lucide-react';
import type { ApplicationRecord } from '../../services/applications';
import { formatShortDate } from '../../lib/dates';
import { cn } from '../../lib/cn';
import { sameNick } from '../../lib/text';
import { Button } from '../../components/ui/Button';
import { Card, EmptyState, Skeleton } from '../../components/ui/primitives';

const PAGE = 30;

export function ResultBadge({ result }: { result: string }) {
  const r = result.toLowerCase();
  const tone = r.startsWith('aprov')
    ? 'bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-900/25 dark:text-emerald-300 dark:ring-emerald-800/60'
    : r.startsWith('reprov')
      ? 'bg-red-50 text-red-700 ring-red-200 dark:bg-red-900/25 dark:text-red-300 dark:ring-red-800/60'
      : r.startsWith('caiu')
        ? 'bg-amber-50 text-amber-800 ring-amber-200 dark:bg-amber-900/25 dark:text-amber-300 dark:ring-amber-800/60'
        : 'bg-sunken text-ink-3 ring-line';
  const Icon = r.startsWith('aprov') ? CircleCheck : r.startsWith('reprov') ? CircleX : r.startsWith('caiu') ? WifiOff : null;
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold tracking-wider whitespace-nowrap uppercase ring-1 ring-inset', tone)}>
      {Icon && <Icon className="size-3" />}
      {result || '—'}
    </span>
  );
}

export function CourseBadge({ course }: { course: string }) {
  return (
    <span
      className={cn(
        'inline-flex h-6 items-center rounded-md px-2 font-display text-xs font-semibold tracking-wider',
        course === 'CFS' ? 'bg-carbon-800 text-gold-400 dark:bg-carbon-700' : 'bg-brand-700 text-white dark:bg-brand-600',
      )}
    >
      {course || '—'}
    </span>
  );
}

const urls = (value: string) => value.match(/https?:\/\/[^\s,;]+/gi) ?? [];

function Students({ record, highlight, onStudent }: { record: ApplicationRecord; highlight?: string; onStudent?: (nick: string) => void }) {
  if (!record.students.length) return <span className="text-ink-3">—</span>;
  return (
    <ul className="space-y-1">
      {record.students.map((s, i) => (
        <li key={i} className="flex flex-wrap items-center gap-2">
          {onStudent ? (
            <button
              onClick={() => onStudent(s.name)}
              className={cn(
                'text-xs font-semibold underline decoration-line-strong decoration-dotted underline-offset-4 transition hover:text-brand-700 hover:decoration-brand-500 dark:hover:text-brand-400',
                highlight && sameNick(s.name, highlight) ? 'text-brand-700 dark:text-brand-400' : 'text-ink',
              )}
              title={`Consultar treinamentos de ${s.name}`}
            >
              {s.name}
            </button>
          ) : (
            <span className="text-xs font-semibold text-ink">{s.name}</span>
          )}
          <ResultBadge result={s.result} />
        </li>
      ))}
    </ul>
  );
}

function Extras({ record }: { record: ApplicationRecord }) {
  const links = urls(record.attachments);
  if (!links.length && !record.comments.trim()) return null;
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-ink-3">
      {links.map((url, i) => (
        <a key={i} href={url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold text-brand-700 hover:underline dark:text-brand-400">
          <Paperclip className="size-3" /> Comprovação{links.length > 1 ? ` ${i + 1}` : ''}
        </a>
      ))}
      {record.comments.trim() && (
        <span className="inline-flex items-start gap-1" title={record.comments}>
          <MessageSquareText className="mt-px size-3 shrink-0" />
          <span className="line-clamp-2">{record.comments}</span>
        </span>
      )}
    </div>
  );
}

/** Lista paginada de registros: tabela em telas médias, cartões no celular. */
export function RecordsList({
  records,
  showTrainer = true,
  highlight,
  onStudent,
  onTrainer,
  empty,
}: {
  records: ApplicationRecord[];
  showTrainer?: boolean;
  /** nick para destacar (aluno consultado) */
  highlight?: string;
  onStudent?: (nick: string) => void;
  onTrainer?: (nick: string) => void;
  empty?: { title: string; description?: string };
}) {
  const [limit, setLimit] = useState(PAGE);
  const visible = records.slice(0, limit);

  if (!records.length) return <EmptyState icon={<CalendarDays className="size-6" />} title={empty?.title ?? 'Nenhum registro encontrado.'} description={empty?.description} className="bg-card/50" />;

  return (
    <Card className="overflow-hidden">
      <table className="hidden w-full text-left md:table">
        <thead>
          <tr className="border-b border-line bg-sunken/70 text-[11px] font-bold tracking-[0.14em] text-ink-3 uppercase">
            <th className="px-5 py-3.5">Data</th>
            <th className="px-5 py-3.5">Curso</th>
            {showTrainer && <th className="px-5 py-3.5">Treinador(a)</th>}
            <th className="px-5 py-3.5">Aluno(s) e resultado</th>
            <th className="px-5 py-3.5">Local</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line text-sm">
          {visible.map((r, i) => (
            <tr key={`${r.postedAt}-${i}`} className="align-top transition-colors hover:bg-sunken/60">
              <td className="px-5 py-3.5 text-xs whitespace-nowrap text-ink-3 tabular-nums">
                <div className="flex items-center gap-1.5" title="Registro">
                  <CalendarDays className="size-3.5 text-brand-600 dark:text-brand-400" /> {formatShortDate(r.postedAt)}
                </div>
                {r.start && (
                  <div className="mt-1 flex items-center gap-1.5 opacity-75" title="Início">
                    <Clock className="size-3.5" /> início {r.start.slice(11, 16) || r.start}
                  </div>
                )}
              </td>
              <td className="px-5 py-3.5">
                <CourseBadge course={r.course} />
              </td>
              {showTrainer && (
                <td className="px-5 py-3.5">
                  {onTrainer ? (
                    <button onClick={() => onTrainer(r.trainer)} className="text-xs font-semibold text-ink-2 hover:text-brand-700 dark:hover:text-brand-400">
                      {r.trainer}
                    </button>
                  ) : (
                    <span className="text-xs font-semibold text-ink-2">{r.trainer}</span>
                  )}
                </td>
              )}
              <td className="px-5 py-3.5">
                <div className="space-y-1.5">
                  <Students record={r} highlight={highlight} onStudent={onStudent} />
                  <Extras record={r} />
                </div>
              </td>
              <td className="px-5 py-3.5 text-xs text-ink-2">
                <div>{r.place || '—'}</div>
                {r.tutoring === 'Sim' && (
                  <span className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-gold-600 dark:text-gold-400">
                    <UserRoundCheck className="size-3.5" /> Com TRE.2
                  </span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <ul className="divide-y divide-line md:hidden">
        {visible.map((r, i) => (
          <li key={`${r.postedAt}-${i}`} className="space-y-2.5 p-4">
            <div className="flex items-center justify-between gap-3">
              <CourseBadge course={r.course} />
              <span className="flex items-center gap-1 text-[11px] text-ink-3 tabular-nums">
                <CalendarDays className="size-3.5" /> {formatShortDate(r.postedAt)}
              </span>
            </div>
            <Students record={r} highlight={highlight} onStudent={onStudent} />
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-ink-3">
              <span className="inline-flex items-center gap-1">
                <MapPin className="size-3.5" /> {r.place || '—'}
              </span>
              {showTrainer && <span>por {r.trainer}</span>}
              {r.tutoring === 'Sim' && <span className="font-semibold text-gold-600 dark:text-gold-400">Com TRE.2</span>}
            </p>
            <Extras record={r} />
          </li>
        ))}
      </ul>

      {records.length > limit && (
        <div className="border-t border-line p-3 text-center">
          <Button variant="ghost" size="sm" onClick={() => setLimit((l) => l + PAGE)}>
            Mostrar mais ({records.length - limit} restantes)
          </Button>
        </div>
      )}
    </Card>
  );
}

export function ListSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <Card className="space-y-3 p-5">
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className="h-12" />
      ))}
    </Card>
  );
}

export function LoadError({ onRetry, message }: { onRetry: () => void; message?: string }) {
  return (
    <EmptyState
      icon={<TriangleAlert className="size-6" />}
      title="Não foi possível consultar a planilha"
      description={message ?? 'Verifique a conexão e tente novamente.'}
      className="bg-card/50"
      action={
        <Button variant="secondary" icon={<RefreshCw className="size-4" />} onClick={onRetry}>
          Tentar novamente
        </Button>
      }
    />
  );
}
