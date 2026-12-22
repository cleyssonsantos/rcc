import { ExternalLink, Inbox, Mail, Medal, PenLine, ShieldCheck, TriangleAlert } from 'lucide-react';
import { mpSubject, topicUrl } from '../../config';
import { Button } from '../../components/ui/Button';
import type { ProposalType } from '../../lib/proposal';
import { typeInfo } from './typeInfo';

export interface SentInfo {
  orderText: string;
  type: ProposalType;
  confidential: boolean;
  mpSent: string[];
  mpFailed: string[];
}

export function SuccessView({ sent, onNew }: { sent: SentInfo; onNew: () => void }) {
  const info = typeInfo(sent.type);
  const Icon = info.icon;
  return (
    <div className="mx-auto max-w-xl animate-fade-up">
      <div className="relative overflow-hidden rounded-3xl border border-line bg-card p-8 text-center shadow-lift sm:p-10">
        <div className="military-grid-light pointer-events-none absolute inset-0" />
        <div className="relative">
          <div className="relative mx-auto grid size-24 place-items-center">
            <span className="absolute inset-0 animate-ping rounded-full bg-brand-500/20 [animation-iteration-count:2]" />
            <span className="absolute inset-0 rounded-full bg-gradient-to-br from-brand-500 to-brand-700 shadow-[0_10px_30px_-8px_rgba(196,35,42,0.6)]" />
            <ShieldCheck className="relative size-11 text-white" />
          </div>
          <p className="mt-6 text-[11px] font-bold tracking-[0.24em] text-brand-600 uppercase dark:text-brand-400">
            {__DEMO__ ? 'Simulação concluída' : sent.confidential ? 'Proposta enviada por MP' : 'Proposta publicada'}
          </p>
          <h2 className="mt-2 font-display text-3xl font-semibold tracking-wide text-ink uppercase">Missão cumprida</h2>
          <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-line bg-sunken px-4 py-1.5 text-sm font-semibold text-ink-2">
            <Icon className="size-4 text-brand-600 dark:text-brand-400" /> {sent.type} · Ordem {sent.orderText}
          </div>

          {sent.confidential && sent.mpSent.length > 0 && (
            <p className="mt-4 flex items-center justify-center gap-1.5 text-sm text-ink-2">
              <Mail className="size-4 text-ink-3" /> MP enviada para {sent.mpSent.join(', ')}.
            </p>
          )}
          {sent.mpFailed.length > 0 && (
            <div className="mx-auto mt-4 flex max-w-sm gap-2 rounded-xl bg-amber-50 p-3 text-left text-sm text-amber-900 ring-1 ring-amber-200 dark:bg-amber-900/20 dark:text-amber-200 dark:ring-amber-800/60">
              <TriangleAlert className="mt-0.5 size-4 shrink-0" />
              <span>
                A MP não chegou para <strong>{sent.mpFailed.join(', ')}</strong>. Mande manualmente com o título “{mpSubject(sent.orderText)}”.
              </span>
            </div>
          )}

          <p className="mx-auto mt-5 max-w-sm text-sm leading-relaxed text-ink-3">
            {__DEMO__
              ? 'Na demonstração nada é enviado. Abra a aba "Prévia de envios" no canto da tela para ver exatamente o que iria para o fórum.'
              : 'Sua proposta será analisada pelo Ministério dos Treinadores. O veredito sai no tópico da ouvidoria.'}
          </p>
          {info.medals && (
            <p className="mx-auto mt-3 inline-flex items-center gap-1.5 rounded-full bg-gold-400/15 px-3 py-1 text-xs font-bold text-gold-600 ring-1 ring-gold-400/40 dark:text-gold-300">
              <Medal className="size-3.5" /> Se aprovado: 20 medalhas temporárias
            </p>
          )}
          <div className="mt-7 flex flex-col justify-center gap-2 sm:flex-row">
            {__DEMO__ ? (
              <Button variant="secondary" icon={<Inbox className="size-4" />} onClick={() => window.dispatchEvent(new Event('tre-ouvidoria:open-outbox'))}>
                Ver prévia de envios
              </Button>
            ) : (
              <a
                href={`${topicUrl()}?view=newest`}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-line bg-card px-4 text-sm font-semibold text-ink-2 transition hover:bg-sunken hover:text-ink"
              >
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
