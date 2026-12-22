import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Eraser, Info, Save, Send, TriangleAlert, X } from 'lucide-react';
import { APP, LOGO_URL, MP_INTERVAL_S, mpSubject, PUBLIC_NOTICE_FOR_MP } from '../../config';
import { useTheme } from '../../hooks/useTheme';
import { useTopic } from '../../hooks/useTopic';
import { useMinistry } from '../../hooks/useMinistry';
import { isEmptyDraft, useDraft } from '../../hooks/useDraft';
import { useToast } from '../../hooks/useToasts';
import { buildBBCode, CONFIDENTIAL_NOTICE, formatOrder, LIMITS, proposalChecks, TEMPLATES, type Proposal } from '../../lib/proposal';
import { postToForumTopic, sendPrivateMessage } from '../../services/forum';
import { cn } from '../../lib/cn';
import { Button } from '../../components/ui/Button';
import { Hero } from './Hero';
import { AuthorsField, DeliveryField, OrderField, Step, TypePicker } from './Fields';
import { Editor } from './Editor';
import { PostPreview, SendCard, type Output } from './Preview';
import { RecentProposals } from './RecentProposals';
import { SendDialog } from './SendDialog';
import { SuccessView, type SentInfo } from './SuccessView';
import { typeInfo } from './typeInfo';

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const POST_TITLE = 'Re: [TRE] Ouvidoria';

export function OuvidoriaPage({ nick }: { nick: string }) {
  const { theme, toggle } = useTheme();
  const { state: topic, refresh } = useTopic();
  const { state: ministry, retry: retryMinistry } = useMinistry();
  const { draft, update, reset, restored } = useDraft();
  const toast = useToast();
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState<SentInfo | null>(null);
  const [demoNote, setDemoNote] = useState(__DEMO__);
  const lastAttempt = useRef<number | null>(null);
  /** MPs já entregues numa tentativa que falhou depois (não reenvia ao tentar de novo) */
  const deliveredMps = useRef<{ order: number; nicks: Set<string> } | null>(null);

  const restoredShown = useRef(false);
  useEffect(() => {
    if (!restored || restoredShown.current) return;
    restoredShown.current = true;
    toast('info', 'Rascunho restaurado', 'Continuamos de onde você parou.', 3500);
  }, [restored, toast]);

  const width = topic.status === 'ok' ? topic.data.width : 2;
  const autoOrder = topic.status === 'ok' ? topic.data.next : null;
  const members = ministry.status === 'ok' ? ministry.members : [];
  const proposal: Proposal = useMemo(
    () => ({
      authors: [nick, ...draft.coAuthors],
      order: draft.manualOrder ?? autoOrder,
      orderWidth: width,
      type: draft.type,
      theme: draft.theme,
      body: draft.body,
      confidential: draft.confidential,
    }),
    [nick, draft, autoOrder, width],
  );
  const orderText = formatOrder(proposal.order, width);
  const fullBBCode = useMemo(() => buildBBCode(proposal), [proposal]);
  const outputs: Output[] = useMemo(() => {
    if (!proposal.confidential) return [{ key: 'post', label: 'Post no tópico', title: POST_TITLE, bbcode: fullBBCode }];
    const mp: Output = { key: 'mp', label: 'MP ao Ministério', title: mpSubject(orderText || '…'), to: members.map((m) => m.nick).join(', ') || '—', bbcode: fullBBCode };
    return PUBLIC_NOTICE_FOR_MP
      ? [{ key: 'post', label: 'Aviso no tópico', title: POST_TITLE, bbcode: buildBBCode(proposal, CONFIDENTIAL_NOTICE) }, mp]
      : [mp];
  }, [proposal, fullBBCode, orderText, members]);
  const checks = useMemo(() => proposalChecks(proposal, members.length), [proposal, members.length]);
  const ok = (id: string) => checks.find((c) => c.id === id)?.ok ?? false;
  const blocked = topic.status === 'unconfigured' ? 'Ouvidoria ainda não configurada: falta o tópico.' : undefined;
  const ready = checks.every((c) => c.ok) && !blocked;

  const applyTemplate = () => {
    if (!draft.type) return;
    if (draft.body.trim() && !window.confirm('Substituir o texto da proposta pelo modelo?')) return;
    update('body', TEMPLATES[draft.type]);
  };

  const send = useCallback(
    async (progress: (message: string) => void) => {
      const order = proposal.order!;
      lastAttempt.current = order;
      const mpSent: string[] = [];
      const mpFailed: string[] = [];
      if (proposal.confidential) {
        if (deliveredMps.current?.order !== order) deliveredMps.current = { order, nicks: new Set() };
        const done = deliveredMps.current.nicks;
        const pending = members.filter((m) => !done.has(m.nick));
        for (let i = 0; i < pending.length; i++) {
          const m = pending[i];
          progress(`Enviando MP ${i + 1} de ${pending.length} para ${m.nick}…`);
          try {
            await sendPrivateMessage(m.nick, mpSubject(orderText), fullBBCode);
            done.add(m.nick);
          } catch {
            mpFailed.push(m.nick);
          }
          if (i < pending.length - 1) {
            for (let s = MP_INTERVAL_S; s > 0; s--) {
              progress(`Aguardando ${s}s antes da próxima MP (proteção anti-flood do fórum)…`);
              await wait(1000);
            }
          }
        }
        mpSent.push(...done);
        if (mpSent.length === 0) throw new Error('Nenhuma MP foi entregue. Confira sua conexão e tente de novo.');
        if (PUBLIC_NOTICE_FOR_MP) {
          progress('Registrando a ordem no tópico…');
          await postToForumTopic(buildBBCode(proposal, CONFIDENTIAL_NOTICE));
        }
      } else {
        progress('Publicando no tópico…');
        await postToForumTopic(fullBBCode);
      }
      lastAttempt.current = null;
      deliveredMps.current = null;
      setSent({ orderText, type: proposal.type!, confidential: proposal.confidential, mpSent, mpFailed });
      setSending(false);
      reset();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      void refresh(true);
    },
    [proposal, members, orderText, fullBBCode, reset, refresh],
  );

  const startNew = () => {
    setSent(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const themeLen = draft.theme.trim().length;
  const typeData = draft.type ? typeInfo(draft.type) : null;
  const doneCount = checks.filter((c) => c.ok).length;

  return (
    <div className="min-h-screen bg-app pb-28 lg:pb-0">
      <Hero nick={nick} topic={topic} yourOrder={proposal.order} width={width} manual={draft.manualOrder !== null} theme={theme} onToggleTheme={toggle} />

      <main className="relative mx-auto -mt-14 max-w-7xl px-4 sm:px-6 lg:px-8">
        {__DEMO__ && demoNote && (
          <div className="mb-6 flex animate-fade-up items-start gap-3 rounded-2xl border border-gold-400/40 bg-card p-4 shadow-card">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-gold-400/15 text-gold-600 dark:text-gold-300">
              <Info className="size-5" />
            </span>
            <div className="min-w-0 flex-1 text-sm text-ink-2">
              <p className="font-semibold text-ink">Versão de demonstração</p>
              <p className="mt-0.5">
                Nada é enviado ao fórum: o que seria postado (ou mandado por MP) aparece em <strong>Prévia de envios</strong>, no canto direito. O tópico, as propostas e o
                Ministério são fictícios. Para entrar com outro nick, acrescente <code className="rounded bg-sunken px-1 py-0.5 text-xs">?as=SeuNick</code> ao endereço.
              </p>
            </div>
            <button onClick={() => setDemoNote(false)} className="rounded-lg p-1.5 text-ink-3 transition hover:bg-sunken hover:text-ink" aria-label="Fechar aviso">
              <X className="size-4" />
            </button>
          </div>
        )}

        {blocked && (
          <div className="mb-6 flex items-start gap-3 rounded-2xl border border-red-300 bg-card p-4 shadow-card dark:border-red-800/70">
            <TriangleAlert className="mt-0.5 size-5 shrink-0 text-red-600" />
            <p className="text-sm text-ink-2">
              <strong className="text-ink">Ouvidoria ainda não configurada.</strong> Falta informar o tópico da ouvidoria no código (veja a seção “Configuração para o
              fórum” da documentação). Dá para montar a proposta, mas o envio fica bloqueado.
            </p>
          </div>
        )}

        {sent ? (
          <div className="pt-6 pb-16">
            <SuccessView sent={sent} onNew={startNew} />
          </div>
        ) : (
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_400px] xl:gap-8">
            <div className="space-y-5">
              <Step
                n={1}
                title="Tipo de envio"
                subtitle="Escolha o que melhor descreve a sua proposta."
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

              <Step n={2} title="Identificação" subtitle="Quem assina e qual a ordem da proposta." done={ok('order')}>
                <div className="space-y-5">
                  <div>
                    <p className="mb-2 text-[11px] font-bold tracking-[0.12em] text-ink-3 uppercase">Nickname</p>
                    <AuthorsField nick={nick} coAuthors={draft.coAuthors} onChange={(list) => update('coAuthors', list)} />
                  </div>
                  <div>
                    <p className="mb-2 text-[11px] font-bold tracking-[0.12em] text-ink-3 uppercase">Ordem</p>
                    <OrderField
                      topic={topic}
                      value={proposal.order}
                      width={width}
                      manual={draft.manualOrder !== null}
                      onManual={(n) => update('manualOrder', n)}
                      onRefresh={() => void refresh()}
                    />
                  </div>
                </div>
              </Step>

              <Step n={3} title="Tema" subtitle="Breve resumo da proposta." done={ok('theme')}>
                <div className="relative">
                  <input
                    value={draft.theme}
                    onChange={(e) => update('theme', e.target.value)}
                    maxLength={LIMITS.themeMax + 40}
                    placeholder={typeData?.placeholder ?? 'Resumo curto e direto da proposta'}
                    className={cn(
                      'h-12 w-full rounded-xl border bg-sunken pr-20 pl-4 text-[15px] text-ink outline-none placeholder:text-ink-3/70 focus:bg-card focus:ring-4',
                      themeLen > LIMITS.themeMax ? 'border-red-400 focus:ring-red-500/15' : 'border-line focus:border-brand-500 focus:ring-brand-500/15',
                    )}
                  />
                  <span
                    className={cn(
                      'pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-xs tabular-nums',
                      themeLen > LIMITS.themeMax ? 'font-semibold text-red-600' : 'text-ink-3',
                    )}
                  >
                    {themeLen}/{LIMITS.themeMax}
                  </span>
                </div>
              </Step>

              <Step n={4} title="Proposta" subtitle="Descrição da proposta e anexos. Quanto mais detalhes, mais fácil a análise." done={ok('body')}>
                <Editor
                  value={draft.body}
                  onChange={(v) => update('body', v)}
                  onTemplate={draft.type ? applyTemplate : undefined}
                  templateLabel={draft.type ? `Usar modelo de ${draft.type.toLowerCase()}` : undefined}
                />
              </Step>

              <Step n={5} title="Forma de envio" subtitle="Veredito inicial: Aguardando análise." done={ready} last>
                <DeliveryField confidential={draft.confidential} onChange={(v) => update('confidential', v)} ministry={ministry} onRetry={() => void retryMinistry()} orderText={orderText} />
              </Step>
            </div>

            <aside className="space-y-4 lg:sticky lg:top-6">
              <PostPreview nick={nick} outputs={outputs} />
              <div className="hidden lg:block">
                <SendCard checks={checks} onSend={() => setSending(true)} confidential={draft.confidential} blocked={blocked} />
              </div>
              <RecentProposals topic={topic} nick={nick} onRefresh={() => void refresh()} />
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
                {doneCount}/{checks.length} etapas
              </p>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-sunken">
                <div className="h-full rounded-full bg-gradient-to-r from-brand-500 to-brand-700 transition-all" style={{ width: `${(doneCount / checks.length) * 100}%` }} />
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
          recipients={members.map((m) => m.nick)}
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
