import { ArrowRight, Check, ExternalLink, House, Laptop } from 'lucide-react';
import { LINKS, SHEETS } from '../../config';
import { inputValueToPtBR } from '../../lib/dates';
import { Button, ButtonLink } from '../../components/ui/Button';
import { Avatar, Badge, Card } from '../../components/ui/primitives';
import type { SubmissionState } from './submission';

const TONE = { Aprovado: 'success', Reprovado: 'danger', Caiu: 'warning' } as const;

export function SuccessCard({ snapshot, onHome, onAnother }: { snapshot: NonNullable<SubmissionState['snapshot']>; onHome: () => void; onAnother: () => void }) {
  const { data, results } = snapshot;
  const approved = results.filter((r) => r.verdict === 'Aprovado').map((r) => r.name);

  return (
    <Card className="mx-auto max-w-2xl overflow-hidden">
      <div className="military-grid relative flex flex-col items-center gap-3 bg-carbon-900 px-6 py-8 text-center text-white">
        <div className="absolute inset-0 bg-gradient-to-b from-emerald-700/35 to-carbon-950/70" />
        <span className="relative grid size-16 place-items-center rounded-full bg-emerald-500 shadow-[0_0_0_8px_rgba(16,185,129,0.18)]">
          <Check className="size-8" strokeWidth={3} />
        </span>
        <h2 className="relative font-display text-2xl font-semibold tracking-wide uppercase">Registro confirmado na planilha</h2>
        <p className="relative text-sm text-white/75">
          {data.course} · {data.applicator} · início {inputValueToPtBR(data.startTime)} · {data.place}
        </p>
      </div>

      <div className="space-y-5 p-6">
        <ul className="divide-y divide-line rounded-xl border border-line">
          {results.map((r) => (
            <li key={r.name} className="flex items-center gap-3 px-4 py-3">
              <Avatar nick={r.name} size={36} />
              <span className="min-w-0 flex-1 truncate font-semibold text-ink">{r.name}</span>
              {r.verdict && <Badge tone={TONE[r.verdict]}>{r.verdict}</Badge>}
            </li>
          ))}
        </ul>

        {approved.length > 0 ? (
          <div className="flex flex-col gap-3 rounded-xl border border-gold-400/40 bg-gold-400/10 p-4 sm:flex-row sm:items-center">
            <p className="flex-1 text-sm text-ink-2">
              Registre no System os alunos aprovados: <strong className="text-ink">{approved.join(' / ')}</strong>.
            </p>
            <ButtonLink href={LINKS.system} variant="gold" icon={<Laptop className="size-4" />}>
              Registrar no System
            </ButtonLink>
          </div>
        ) : (
          <p className="rounded-xl bg-sunken p-4 text-sm text-ink-3">Não há aprovados nesta aplicação. Não é necessário registrar no System.</p>
        )}

        <div className="flex flex-wrap justify-center gap-2 border-t border-line pt-5">
          <ButtonLink href={SHEETS.applications.url} icon={<ExternalLink className="size-4" />}>
            Conferir planilha
          </ButtonLink>
          <Button variant="secondary" icon={<House className="size-4" />} onClick={onHome}>
            Página inicial
          </Button>
          <Button onClick={onAnother}>
            Aplicar outra aula <ArrowRight className="size-4" />
          </Button>
        </div>
      </div>
    </Card>
  );
}
