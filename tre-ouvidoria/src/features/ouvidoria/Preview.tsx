import { useState } from 'react';
import { Check, CircleDashed, Code, Copy, Eye, Mail, MessageSquareText, Send } from 'lucide-react';
import { BBCodeView } from '../../components/BBCodeView';
import { Avatar, Segmented } from '../../components/ui/primitives';
import { Button } from '../../components/ui/Button';
import { copyText } from '../../lib/clipboard';
import { cn } from '../../lib/cn';
import type { Check as CheckItem } from '../../lib/proposal';
import { useToast } from '../../hooks/useToasts';

export interface Output {
  key: 'post' | 'mp';
  label: string;
  /** título da faixa: "Re: [TRE] Ouvidoria" ou o assunto da MP */
  title: string;
  /** destinatários (MP) */
  to?: string;
  bbcode: string;
}

/** Mostra o que vai ser enviado, como vai aparecer no fórum. */
export function PostPreview({ nick, outputs }: { nick: string; outputs: Output[] }) {
  const [tab, setTab] = useState<'visual' | 'code'>('visual');
  const [which, setWhich] = useState<Output['key']>('post');
  const out = outputs.find((o) => o.key === which) ?? outputs[0];
  const toast = useToast();
  const copy = async () => {
    const ok = await copyText(out.bbcode);
    toast(ok ? 'success' : 'error', ok ? 'Copiado' : 'Não copiou', ok ? 'BBCode copiado.' : 'Selecione o texto e copie manualmente.');
  };
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-card shadow-card">
      <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
        <div className="flex items-center gap-2">
          <MessageSquareText className="size-4 text-brand-600 dark:text-brand-400" />
          <h3 className="font-display text-sm font-semibold tracking-wide text-ink uppercase">Prévia</h3>
        </div>
        <Segmented
          size="sm"
          value={tab}
          onChange={setTab}
          options={[
            { value: 'visual', label: <><Eye className="size-3.5" /> Visual</> },
            { value: 'code', label: <><Code className="size-3.5" /> BBCode</> },
          ]}
        />
      </div>
      {outputs.length > 1 && (
        <div className="flex gap-1 border-b border-line bg-sunken px-3 py-2" role="tablist">
          {outputs.map((o) => (
            <button
              key={o.key}
              role="tab"
              aria-selected={o.key === out.key}
              onClick={() => setWhich(o.key)}
              className={cn(
                'inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition',
                o.key === out.key ? 'bg-card text-ink shadow-sm ring-1 ring-line' : 'text-ink-3 hover:text-ink',
              )}
            >
              {o.key === 'mp' ? <Mail className="size-3.5" /> : <MessageSquareText className="size-3.5" />} {o.label}
            </button>
          ))}
        </div>
      )}

      {tab === 'visual' ? (
        <div className="max-h-[52vh] overflow-y-auto">
          <div className="flex items-center gap-2 bg-gradient-to-r from-brand-800 to-brand-700 px-4 py-2 text-[11px] font-semibold text-white/90">
            {out.key === 'mp' && <Mail className="size-3.5 shrink-0" />}
            <span className="truncate">{out.title}</span>
            <span className="ml-auto shrink-0 text-white/60">agora</span>
          </div>
          {out.to && (
            <p className="border-b border-line bg-sunken px-4 py-2 text-xs text-ink-3">
              Para: <span className="font-semibold text-ink-2">{out.to}</span>
            </p>
          )}
          <div className="flex items-center gap-3 border-b border-line bg-sunken px-4 py-3">
            <Avatar nick={nick} size={38} />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-ink">{nick}</p>
              <p className="text-[11px] text-ink-3">Companhia dos Treinadores</p>
            </div>
          </div>
          <BBCodeView source={out.bbcode} className="px-4 py-4 text-[13.5px] leading-relaxed break-words text-ink-2" />
        </div>
      ) : (
        <pre className="max-h-[52vh] overflow-auto bg-carbon-900 px-4 py-4 font-mono text-[12px] leading-relaxed whitespace-pre-wrap break-words text-rose-50/90">{out.bbcode}</pre>
      )}
      <div className="flex justify-end border-t border-line px-3 py-2">
        <button type="button" onClick={copy} className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-ink-2 transition hover:bg-sunken hover:text-ink">
          <Copy className="size-3.5" /> Copiar BBCode
        </button>
      </div>
    </div>
  );
}

/** Lista do que falta + botão de envio. */
export function SendCard({ checks, onSend, confidential, blocked }: { checks: CheckItem[]; onSend: () => void; confidential: boolean; blocked?: string }) {
  const done = checks.filter((c) => c.ok).length;
  const ready = done === checks.length && !blocked;
  return (
    <div className="rounded-2xl border border-line bg-card p-4 shadow-card">
      <div className="flex items-center justify-between">
        <p className="text-[11px] font-bold tracking-[0.14em] text-ink-3 uppercase">Pronto para enviar</p>
        <span className="font-display text-sm font-semibold text-ink tabular-nums">
          {done}/{checks.length}
        </span>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-sunken">
        <div className="h-full rounded-full bg-gradient-to-r from-gold-400 to-gold-500 transition-all duration-500" style={{ width: `${(done / checks.length) * 100}%` }} />
      </div>
      <ul className="mt-3 space-y-1.5">
        {checks.map((c) => (
          <li key={c.id} className={cn('flex items-start gap-2 text-sm', c.ok ? 'text-ink-2' : 'text-ink-3')}>
            {c.ok ? (
              <span className="mt-0.5 grid size-4 shrink-0 place-items-center rounded-full bg-emerald-500 text-white">
                <Check className="size-3" strokeWidth={3.5} />
              </span>
            ) : (
              <CircleDashed className="mt-0.5 size-4 shrink-0" />
            )}
            <span>
              {c.label}
              {!c.ok && c.hint && <span className="block text-xs text-ink-3/80">{c.hint}</span>}
            </span>
          </li>
        ))}
      </ul>
      <Button size="lg" variant={ready ? 'gold' : 'primary'} className="mt-4 w-full" disabled={!ready} onClick={onSend} icon={<Send className="size-4" />}>
        {confidential ? 'Enviar por MP' : 'Enviar proposta'}
      </Button>
      <p className={cn('mt-2 text-center text-[11px]', blocked ? 'font-semibold text-red-600 dark:text-red-400' : 'text-ink-3')}>
        {blocked ?? (confidential ? 'Manda MP ao Ministério dos Treinadores com a sua conta do fórum.' : 'Publica no tópico da ouvidoria com a sua conta do fórum.')}
      </p>
    </div>
  );
}
