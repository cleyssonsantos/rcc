import { memo, useState } from 'react';
import { ChevronRight, CircleCheck, Code, Lock, Send, Users, X } from 'lucide-react';
import { ANTI_SPAM_SECONDS, ART } from '../../config';
import type { Block } from '../../lib/blocks';
import { splitNicks } from '../../lib/text';
import { sendBulkPrivateMessages } from '../../services/forum';
import { useToast } from '../../hooks/useToasts';
import { RichText } from '../../components/RichText';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/primitives';

/** Linha "mp" do roteiro: assunto na coluna B, corpo (BBCode) na coluna C. */
export const PrivateMessageBlock = memo(function PrivateMessageBlock({ block, sent, onSent }: { block: Block; sent: boolean; onSent: (id: string) => void }) {
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [showSource, setShowSource] = useState(false);
  const [nicks, setNicks] = useState('');
  const [sending, setSending] = useState(false);
  const [progress, setProgress] = useState('');
  const [sentTo, setSentTo] = useState('');
  const [retry, setRetry] = useState(false);

  const handleSend = async () => {
    const recipients = splitNicks(nicks);
    if (recipients.length === 0 || sending) return;
    setSending(true);
    const result = await sendBulkPrivateMessages(recipients, block.content || 'Mensagem do Instrutor', block.extra || '', ANTI_SPAM_SECONDS, setProgress);
    setSending(false);
    setProgress('');
    if (result.sent.length > 0) {
      setSentTo(result.sent.join(', '));
      onSent(block.id);
      if (result.failed.length > 0) toast('error', 'MP parcialmente enviada', `Enviado para: ${result.sent.length}. Falha ao enviar para: ${result.failed.join(', ')}.`, 9000);
      else toast('success', 'MP enviada', `Mensagem enviada para ${result.sent.join(', ')}.`);
      setOpen(false);
      setNicks('');
    } else {
      setRetry(true);
      toast('error', 'Falha no envio', `Falha total. Nicks não enviados: ${result.failed.join(', ')}.`, 9000);
    }
  };

  if (sent) {
    return (
      <div className="my-4 flex animate-fade-in items-center gap-3 rounded-2xl border border-sky-200 bg-sky-50/70 px-4 py-3 dark:border-sky-900/50 dark:bg-sky-950/30">
        <CircleCheck className="size-5 shrink-0 text-sky-600 dark:text-sky-400" />
        <div className="min-w-0">
          <p className="text-[11px] font-bold tracking-widest text-sky-700 uppercase dark:text-sky-300">MP enviada</p>
          <p className="truncate text-sm text-ink-2">
            Para: <strong className="text-ink">{sentTo || '—'}</strong>
          </p>
        </div>
      </div>
    );
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="group my-5 flex w-full items-center justify-between gap-3 rounded-2xl border border-brand-200 bg-brand-50/60 p-4 text-left transition hover:border-brand-300 hover:bg-brand-50 dark:border-brand-900/60 dark:bg-brand-950/40 dark:hover:border-brand-800"
      >
        <div className="flex min-w-0 items-center gap-3">
          <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-card ring-1 ring-brand-200 dark:ring-brand-800">
            <img src={ART.privateMessage} alt="" className="size-6 object-contain" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-bold tracking-widest text-brand-700 uppercase dark:text-brand-400">Mensagem privada</p>
            <p className="truncate text-sm font-medium text-ink-2">
              <RichText text={block.content} />
            </p>
          </div>
        </div>
        <span className="flex shrink-0 items-center gap-1 text-xs font-semibold text-brand-700 dark:text-brand-400">
          Enviar <ChevronRight className="size-4 transition group-hover:translate-x-0.5" />
        </span>
      </button>
    );
  }

  return (
    <div className="my-5 animate-fade-in overflow-hidden rounded-2xl border border-brand-300 bg-card shadow-lift dark:border-brand-800">
      <div className="flex items-center justify-between border-b border-line bg-brand-50/60 px-4 py-2.5 dark:bg-brand-950/40">
        <span className="flex items-center gap-2 text-[11px] font-bold tracking-widest text-brand-700 uppercase dark:text-brand-400">
          <Lock className="size-3.5" /> Mensagem privada
        </span>
        <div className="flex items-center gap-1">
          <button onClick={() => setShowSource((s) => !s)} className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-ink-3 hover:bg-sunken hover:text-ink">
            <Code className="size-3.5" /> {showSource ? 'Ocultar conteúdo' : 'Ver conteúdo'}
          </button>
          <button onClick={() => setOpen(false)} className="rounded-lg p-1 text-ink-3 hover:bg-sunken hover:text-red-500" aria-label="Fechar">
            <X className="size-4" />
          </button>
        </div>
      </div>
      <div className="space-y-3 p-4">
        <p className="text-sm text-ink-2">
          <span className="font-semibold text-ink">Assunto:</span> <RichText text={block.content || 'Mensagem do Instrutor'} />
        </p>
        {showSource && <pre className="max-h-56 overflow-auto rounded-xl bg-olive-950 p-3 font-mono text-[11px] leading-relaxed whitespace-pre-wrap text-brand-100">{block.extra || '(sem conteúdo)'}</pre>}
        <div className="flex flex-col gap-2 md:flex-row">
          <div className="flex-1">
            <Input
              icon={<Users className="size-4" />}
              value={nicks}
              autoFocus
              disabled={sending}
              onChange={(e) => setNicks(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              placeholder="Nick1 / Nick2 / Nick3"
              aria-label="Destinatários da MP"
            />
          </div>
          <Button onClick={handleSend} loading={sending} disabled={!nicks.trim()} icon={!sending ? <Send className="size-4" /> : undefined} className="md:min-w-[190px]">
            <span className="max-w-[200px] truncate">{sending ? progress || 'Enviando...' : retry ? 'Tentar novamente' : 'Enviar'}</span>
          </Button>
        </div>
        <p className="text-xs text-ink-3">Vários alunos: separe com “/”. Entre um envio e outro há uma espera de {ANTI_SPAM_SECONDS}s (anti-flood do fórum).</p>
      </div>
    </div>
  );
});
