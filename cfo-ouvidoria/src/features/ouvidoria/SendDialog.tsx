import { useEffect, useRef, useState } from 'react';
import { ExternalLink, Info, LoaderCircle, Send, ShieldCheck, TriangleAlert, X } from 'lucide-react';
import { TOPIC } from '../../config';
import { Button } from '../../components/ui/Button';
import { cn } from '../../lib/cn';
import { authorsLine, statusText, type Proposal } from '../../lib/proposal';
import type { OrderState } from '../../hooks/useOrder';
import { typeInfo } from './typeInfo';

interface Notice {
  tone: 'info' | 'warning';
  text: string;
  action?: { label: string; run: () => void };
  link?: boolean;
}

type Phase = 'checking' | 'review' | 'sending' | 'error';

/**
 * Confirmação antes de publicar. Ao abrir, relê o tópico: se alguém publicou enquanto a
 * pessoa escrevia, o número de ordem automático é atualizado e isso é avisado.
 */
export function SendDialog({
  proposal,
  manual,
  recheck,
  onUseAuto,
  lastAttempt,
  send,
  onClose,
}: {
  proposal: Proposal;
  manual: boolean;
  recheck: () => Promise<OrderState>;
  onUseAuto: () => void;
  /** número usado numa tentativa anterior que falhou (pode ter sido publicada mesmo assim) */
  lastAttempt: number | null;
  send: () => Promise<void>;
  onClose: () => void;
}) {
  const [phase, setPhase] = useState<Phase>('checking');
  const [notice, setNotice] = useState<Notice | null>(null);
  const [error, setError] = useState('');
  const orderBefore = useRef(proposal.order);
  const panelRef = useRef<HTMLDivElement>(null);

  const check = async () => {
    setPhase('checking');
    setNotice(null);
    orderBefore.current = proposal.order;
    const s = await recheck();
    let n: Notice | null = null;
    if (s.status === 'ok') {
      const { latest, next } = s.info;
      if (lastAttempt !== null && latest >= lastAttempt) {
        n = {
          tone: 'warning',
          text: `A tentativa anterior pode ter sido publicada: o Nº ${lastAttempt} já aparece no tópico. Confira antes de enviar de novo para não duplicar.`,
          link: true,
        };
      } else if (manual && (proposal.order ?? 0) <= latest) {
        n = {
          tone: 'warning',
          text: `O último número publicado no tópico é o ${latest}, então o Nº ${proposal.order} já foi usado.`,
          action: { label: `Usar Nº ${next}`, run: onUseAuto },
        };
      } else if (!manual && orderBefore.current !== null && orderBefore.current !== next) {
        n = { tone: 'info', text: `Alguém publicou enquanto você escrevia: seu número de ordem passou de ${orderBefore.current} para ${next}.` };
      }
    } else if (s.status === 'error') {
      n = { tone: 'warning', text: `Não deu para conferir o número de ordem agora (${s.message}). Confira no tópico se o Nº ${proposal.order} está livre.`, link: true };
    }
    setNotice(n);
    setPhase('review');
  };

  useEffect(() => {
    void check();
    panelRef.current?.focus();
    // só ao abrir
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && phase !== 'sending' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [phase, onClose]);

  const publish = async () => {
    setPhase('sending');
    try {
      await send();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha desconhecida ao publicar.');
      setPhase('error');
    }
  };

  const info = proposal.type ? typeInfo(proposal.type) : null;
  const Icon = info?.icon;
  const rows: [string, string][] = [
    ['Autor(es)', authorsLine(proposal.authors)],
    ['Tipo', proposal.type ?? '—'],
    ['Síntese', proposal.synthesis.trim()],
    ['Status', statusText(proposal.sentToLeadership)],
  ];

  return (
    <div className="fixed inset-0 z-50 grid animate-fade-in place-items-center overflow-y-auto bg-olive-950/70 p-4 backdrop-blur-sm" onMouseDown={(e) => e.target === e.currentTarget && phase !== 'sending' && onClose()}>
      <div ref={panelRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="send-title" className="w-full max-w-lg animate-fade-up overflow-hidden rounded-3xl border border-line bg-card shadow-lift outline-none">
        <div className="military-grid relative bg-olive-900 px-6 py-5 text-white">
          <button
            onClick={onClose}
            disabled={phase === 'sending'}
            className="absolute top-4 right-4 grid size-8 place-items-center rounded-lg text-white/60 transition hover:bg-white/10 hover:text-white disabled:opacity-30"
            aria-label="Fechar"
          >
            <X className="size-4" />
          </button>
          <p className="text-[10px] font-bold tracking-[0.22em] text-gold-400 uppercase">Confirmar envio</p>
          <div className="mt-2 flex items-center gap-4">
            {Icon && (
              <span className="grid size-12 place-items-center rounded-2xl bg-white/10 ring-1 ring-white/15">
                <Icon className="size-6 text-gold-400" />
              </span>
            )}
            <div>
              <h2 id="send-title" className="font-display text-2xl font-semibold tracking-wide uppercase">
                {proposal.type}
              </h2>
              <p className="text-sm text-white/60">
                Número de ordem{' '}
                {phase === 'checking' ? (
                  <LoaderCircle className="inline size-3.5 animate-spin" />
                ) : (
                  <strong className="font-display text-lg text-gold-400 tabular-nums">Nº {proposal.order}</strong>
                )}
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-4 px-6 py-5">
          <dl className="divide-y divide-line rounded-2xl border border-line">
            {rows.map(([k, v]) => (
              <div key={k} className="grid grid-cols-[96px_1fr] gap-3 px-4 py-2.5 text-sm">
                <dt className="text-[11px] font-bold tracking-[0.1em] text-ink-3 uppercase">{k}</dt>
                <dd className="break-words text-ink-2">{v}</dd>
              </div>
            ))}
          </dl>

          {phase === 'checking' && (
            <p className="flex items-center gap-2 text-sm text-ink-3">
              <LoaderCircle className="size-4 animate-spin" /> Conferindo o número de ordem no tópico…
            </p>
          )}

          {notice && phase !== 'checking' && (
            <div
              className={cn(
                'flex gap-3 rounded-xl p-3.5 text-sm ring-1',
                notice.tone === 'warning'
                  ? 'bg-amber-50 text-amber-900 ring-amber-200 dark:bg-amber-900/20 dark:text-amber-200 dark:ring-amber-800/60'
                  : 'bg-sky-50 text-sky-900 ring-sky-200 dark:bg-sky-900/20 dark:text-sky-200 dark:ring-sky-800/60',
              )}
            >
              {notice.tone === 'warning' ? <TriangleAlert className="mt-0.5 size-4 shrink-0" /> : <Info className="mt-0.5 size-4 shrink-0" />}
              <div className="min-w-0">
                <p>{notice.text}</p>
                <div className="mt-2 flex flex-wrap gap-3">
                  {notice.action && (
                    <button
                      onClick={() => {
                        notice.action!.run();
                        setNotice(null);
                      }}
                      className="font-semibold underline underline-offset-2"
                    >
                      {notice.action.label}
                    </button>
                  )}
                  {notice.link && (
                    <a href={`${TOPIC.url}?view=newest`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold underline underline-offset-2">
                      Abrir o tópico <ExternalLink className="size-3.5" />
                    </a>
                  )}
                </div>
              </div>
            </div>
          )}

          {phase === 'error' && (
            <div className="flex gap-3 rounded-xl bg-red-50 p-3.5 text-sm text-red-900 ring-1 ring-red-200 dark:bg-red-900/20 dark:text-red-200 dark:ring-red-800/60">
              <TriangleAlert className="mt-0.5 size-4 shrink-0" />
              <div>
                <p className="font-semibold">Não foi possível publicar.</p>
                <p className="mt-0.5">{error}</p>
                <p className="mt-1 text-xs opacity-80">Seu texto continua salvo. Confira o tópico antes de tentar de novo.</p>
              </div>
            </div>
          )}

          <p className="flex items-start gap-2 text-xs text-ink-3">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-brand-600 dark:text-brand-400" />
            A proposta será publicada no tópico da ouvidoria do CFO com a sua conta do fórum, do mesmo jeito que a prévia mostra.
          </p>
        </div>

        <div className="flex flex-col-reverse gap-2 border-t border-line bg-sunken px-6 py-4 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose} disabled={phase === 'sending'}>
            Voltar e editar
          </Button>
          {phase === 'error' ? (
            <Button variant="primary" onClick={() => void check()} icon={<Send className="size-4" />}>
              Conferir e tentar de novo
            </Button>
          ) : (
            <Button variant="gold" onClick={publish} loading={phase === 'sending'} disabled={phase === 'checking' || !proposal.order} icon={<Send className="size-4" />}>
              {phase === 'sending' ? 'Publicando…' : 'Publicar no tópico'}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
