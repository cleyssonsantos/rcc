import { ExternalLink, Inbox, PenLine, ShieldCheck } from 'lucide-react';
import { TOPIC } from '../../config';
import { Button } from '../../components/ui/Button';
import type { ProposalType } from '../../lib/proposal';
import { typeInfo } from './typeInfo';

export function SuccessView({ order, type, onNew }: { order: number; type: ProposalType; onNew: () => void }) {
  const Icon = typeInfo(type).icon;
  return (
    <div className="mx-auto max-w-xl animate-fade-up">
      <div className="relative overflow-hidden rounded-3xl border border-line bg-card p-8 text-center shadow-lift sm:p-10">
        <div className="military-grid-light pointer-events-none absolute inset-0" />
        <div className="relative">
          <div className="relative mx-auto grid size-24 place-items-center">
            <span className="absolute inset-0 animate-ping rounded-full bg-gold-400/20 [animation-iteration-count:2]" />
            <span className="absolute inset-0 rounded-full bg-gradient-to-br from-gold-300 to-gold-500 shadow-glow" />
            <ShieldCheck className="relative size-11 text-olive-950" />
          </div>
          <p className="mt-6 text-[11px] font-bold tracking-[0.24em] text-brand-600 uppercase dark:text-gold-400">{__DEMO__ ? 'Simulação concluída' : 'Proposta publicada'}</p>
          <h2 className="mt-2 font-display text-3xl font-semibold tracking-wide text-ink uppercase">Missão cumprida</h2>
          <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-line bg-sunken px-4 py-1.5 text-sm font-semibold text-ink-2">
            <Icon className="size-4 text-brand-600 dark:text-gold-400" /> {type} · Nº {order}
          </div>
          <p className="mx-auto mt-5 max-w-sm text-sm leading-relaxed text-ink-3">
            {__DEMO__
              ? 'Na demonstração nada é publicado. Abra a aba "Prévia de envios" no canto da tela para ver exatamente o que iria para o tópico.'
              : 'Sua proposta já está no tópico da ouvidoria e será analisada pela liderança do CFO. Acompanhe por lá a resposta.'}
          </p>
          <div className="mt-7 flex flex-col justify-center gap-2 sm:flex-row">
            {__DEMO__ ? (
              <Button variant="secondary" icon={<Inbox className="size-4" />} onClick={() => window.dispatchEvent(new Event('cfo-ouvidoria:open-outbox'))}>
                Ver prévia de envios
              </Button>
            ) : (
              <a href={`${TOPIC.path}?view=newest`} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-line bg-card px-4 text-sm font-semibold text-ink-2 transition hover:bg-sunken hover:text-ink">
                Ver no tópico <ExternalLink className="size-4" />
              </a>
            )}
            <Button variant="primary" icon={<PenLine className="size-4" />} onClick={onNew}>
              Enviar outra proposta
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
