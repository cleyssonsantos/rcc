import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Eraser, Info, Save, Send, X } from 'lucide-react';
import { APP, LOGO_URL, TOPIC } from '../../config';
import { useTheme } from '../../hooks/useTheme';
import { useOrder } from '../../hooks/useOrder';
import { isEmptyDraft, useDraft } from '../../hooks/useDraft';
import { useToast } from '../../hooks/useToasts';
import { buildBBCode, LIMITS, proposalChecks, TEMPLATES, type Proposal, type ProposalType } from '../../lib/proposal';
import { postToForumTopic } from '../../services/forum';
import { cn } from '../../lib/cn';
import { Button } from '../../components/ui/Button';
import { Hero } from './Hero';
import { AuthorsField, OrderField, StatusToggle, Step, TypePicker } from './Fields';
import { Editor } from './Editor';
import { PostPreview, SendCard } from './Preview';
import { SendDialog } from './SendDialog';
import { SuccessView } from './SuccessView';
import { typeInfo } from './typeInfo';

export function OuvidoriaPage({ nick }: { nick: string }) {
  const { theme, toggle } = useTheme();
  const { state: order, refresh } = useOrder();
  const { draft, update, reset, restored } = useDraft();
  const toast = useToast();
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState<{ order: number; type: ProposalType } | null>(null);
  const [demoNote, setDemoNote] = useState(__DEMO__);
  const lastAttempt = useRef<number | null>(null);

  const restoredShown = useRef(false);
  useEffect(() => {
    if (!restored || restoredShown.current) return;
    restoredShown.current = true;
    toast('info', 'Rascunho restaurado', 'Continuamos de onde você parou.', 3500);
  }, [restored, toast]);

  const autoOrder = order.status === 'ok' ? order.info.next : null;
  const proposal: Proposal = useMemo(
    () => ({
      authors: [nick, ...draft.coAuthors],
      order: draft.manualOrder ?? autoOrder,
      type: draft.type,
      synthesis: draft.synthesis,
      explanation: draft.explanation,
      sentToLeadership: draft.sentToLeadership,
    }),
    [nick, draft, autoOrder],
  );
  const bbcode = useMemo(() => buildBBCode(proposal), [proposal]);
  const checks = useMemo(() => proposalChecks(proposal), [proposal]);
  const ok = (id: string) => checks.find((c) => c.id === id)?.ok ?? false;
  const ready = checks.every((c) => c.ok);

  const applyTemplate = () => {
    if (!draft.type) return;
    const tpl = TEMPLATES[draft.type];
    if (draft.explanation.trim() && !window.confirm('Substituir o texto da explicação pelo modelo?')) return;
    update('explanation', tpl);
  };

  const send = useCallback(async () => {
    lastAttempt.current = proposal.order;
    await postToForumTopic(TOPIC.id, bbcode);
    lastAttempt.current = null;
    setSent({ order: proposal.order!, type: proposal.type! });
    setSending(false);
    reset();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    void refresh(true);
  }, [proposal, bbcode, reset, refresh]);

  const startNew = () => {
    setSent(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const synthesisLen = draft.synthesis.trim().length;
  const typeData = draft.type ? typeInfo(draft.type) : null;

  return (
    <div className="min-h-screen bg-app pb-28 lg:pb-0">
      <Hero nick={nick} order={order} yourOrder={proposal.order} manual={draft.manualOrder !== null} theme={theme} onToggleTheme={toggle} />

      <main className="relative mx-auto -mt-14 max-w-7xl px-4 sm:px-6 lg:px-8">
        {__DEMO__ && demoNote && (
          <div className="mb-6 flex animate-fade-up items-start gap-3 rounded-2xl border border-gold-400/40 bg-card p-4 shadow-card">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-gold-400/15 text-gold-600 dark:text-gold-300">
              <Info className="size-5" />
            </span>
            <div className="min-w-0 flex-1 text-sm text-ink-2">
              <p className="font-semibold text-ink">Versão de demonstração</p>
              <p className="mt-0.5">
                Nada é publicado no fórum: o que seria enviado aparece em <strong>Prévia de envios</strong>, no canto direito. O número de ordem é simulado. Para entrar com outro nick,
                acrescente <code className="rounded bg-sunken px-1 py-0.5 text-xs">?as=SeuNick</code> ao endereço.
              </p>
            </div>
            <button onClick={() => setDemoNote(false)} className="rounded-lg p-1.5 text-ink-3 transition hover:bg-sunken hover:text-ink" aria-label="Fechar aviso">
              <X className="size-4" />
            </button>
          </div>
        )}

        {sent ? (
          <div className="pt-6 pb-16">
            <SuccessView order={sent.order} type={sent.type} onNew={startNew} />
          </div>
        ) : (
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_400px] xl:gap-8">
            <div className="space-y-5">
              <Step
                n={1}
                title="Tipo da proposta"
                subtitle="Escolha o que melhor descreve o que você quer propor."
                done={ok('type')}
                aside={
                  !isEmptyDraft(draft) && (
                    <span className="flex items-center gap-2 text-[11px] text-ink-3">
                      <Save className="size-3.5" /> Rascunho salvo
                      <button
                        type="button"
                        onClick={() => window.confirm('Apagar tudo o que foi preenchido?') && reset()}
                        className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-semibold text-ink-2 transition hover:bg-red-500/10 hover:text-red-600"
                      >
                        <Eraser className="size-3.5" /> Limpar
                      </button>
                    </span>
                  )
                }
              >
                <TypePicker value={draft.type} onChange={(t) => update('type', t)} />
              </Step>

              <Step n={2} title="Identificação" subtitle="Quem assina e qual o número de ordem da proposta." done={ok('order')}>
                <div className="space-y-5">
                  <div>
                    <p className="mb-2 text-[11px] font-bold tracking-[0.12em] text-ink-3 uppercase">Autor(es)</p>
                    <AuthorsField nick={nick} coAuthors={draft.coAuthors} onChange={(list) => update('coAuthors', list)} />
                  </div>
                  <div>
                    <p className="mb-2 text-[11px] font-bold tracking-[0.12em] text-ink-3 uppercase">Número de ordem</p>
                    <OrderField order={order} value={proposal.order} manual={draft.manualOrder !== null} onManual={(n) => update('manualOrder', n)} onRefresh={() => void refresh()} />
                  </div>
                </div>
              </Step>

              <Step n={3} title="Síntese" subtitle="Em uma frase: o que você propõe?" done={ok('synthesis')}>
                <div className="relative">
                  <input
                    value={draft.synthesis}
                    onChange={(e) => update('synthesis', e.target.value)}
                    maxLength={LIMITS.synthesisMax + 40}
                    placeholder={typeData?.placeholder ?? 'Resumo curto e direto da proposta'}
                    className={cn(
                      'h-12 w-full rounded-xl border bg-sunken pr-20 pl-4 text-[15px] text-ink outline-none placeholder:text-ink-3/70 focus:bg-card focus:ring-4',
                      synthesisLen > LIMITS.synthesisMax ? 'border-red-400 focus:ring-red-500/15' : 'border-line focus:border-brand-500 focus:ring-brand-500/15',
                    )}
                  />
                  <span
                    className={cn(
                      'pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-xs tabular-nums',
                      synthesisLen > LIMITS.synthesisMax ? 'font-semibold text-red-600' : 'text-ink-3',
                    )}
                  >
                    {synthesisLen}/{LIMITS.synthesisMax}
                  </span>
                </div>
              </Step>

              <Step
                n={4}
                title="Explicação"
                subtitle="Detalhe a proposta. Quanto mais claro, mais fácil para a liderança analisar."
                done={ok('explanation')}
              >
                <Editor
                  value={draft.explanation}
                  onChange={(v) => update('explanation', v)}
                  onTemplate={draft.type ? applyTemplate : undefined}
                  templateLabel={draft.type ? `Usar modelo de ${draft.type.toLowerCase()}` : undefined}
                />
              </Step>

              <Step n={5} title="Status" subtitle="Como a proposta chega para a liderança." done={ready} last>
                <StatusToggle value={draft.sentToLeadership} onChange={(v) => update('sentToLeadership', v)} />
              </Step>
            </div>

            <aside className="space-y-4 lg:sticky lg:top-6">
              <PostPreview nick={nick} bbcode={bbcode} />
              <div className="hidden lg:block">
                <SendCard checks={checks} onSend={() => setSending(true)} />
              </div>
            </aside>
          </div>
        )}
      </main>

      <footer className="mx-auto mt-16 max-w-7xl px-4 pb-10 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center gap-3 border-t border-line pt-8 text-center">
          <img src={LOGO_URL} alt="" className="h-10 opacity-80" />
          <p className="font-display text-xs font-semibold tracking-[0.2em] text-ink-2 uppercase">{APP.credits}</p>
          <p className="text-[11px] text-ink-3">{APP.rights}</p>
        </div>
      </footer>

      {!sent && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-card/95 px-4 py-3 backdrop-blur-md lg:hidden">
          <div className="mx-auto flex max-w-xl items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-bold tracking-[0.12em] text-ink-3 uppercase">
                {checks.filter((c) => c.ok).length}/{checks.length} etapas
              </p>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-sunken">
                <div className="h-full rounded-full bg-gradient-to-r from-gold-400 to-gold-500 transition-all" style={{ width: `${(checks.filter((c) => c.ok).length / checks.length) * 100}%` }} />
              </div>
            </div>
            <Button variant={ready ? 'gold' : 'primary'} disabled={!ready} onClick={() => setSending(true)} icon={<Send className="size-4" />}>
              Enviar
            </Button>
          </div>
        </div>
      )}

      {sending && (
        <SendDialog
          proposal={proposal}
          manual={draft.manualOrder !== null}
          recheck={() => refresh(true)}
          onUseAuto={() => update('manualOrder', null)}
          lastAttempt={lastAttempt.current}
          send={send}
          onClose={() => setSending(false)}
        />
      )}
    </div>
  );
}
