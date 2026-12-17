import { useMemo, useRef, useState } from 'react';
import { CircleCheck, CircleX, ClipboardPaste, FileSignature, History, Mail, MessageSquareShare, ScanSearch, Trash2, UserRound } from 'lucide-react';
import { ANTI_SPAM_SECONDS, ART, FORUM_REPORT_TOPIC_ID } from '../../config';
import type { ViewProps } from '../../views';
import { postToForumTopic, sendBulkPrivateMessages } from '../../services/forum';
import { activityResultMessage, forumActivityReport, MP_SUBJECT_APPROVAL, MP_SUBJECT_REPROVAL } from '../../templates';
import { splitNicks } from '../../lib/text';
import { cn } from '../../lib/cn';
import { useToast } from '../../hooks/useToasts';
import { useReportDraft } from '../report/draft';
import { Button } from '../../components/ui/Button';
import { Card, Input, Label, PageHeader } from '../../components/ui/primitives';
import { findMissingTags, forumMotive, mpMotives, REQUIRED_TAGS, reportReasons } from './rules';

interface Result {
  approved: boolean;
  missing: string[];
}

export default function CorrectionView({ user, navigate }: ViewProps) {
  const toast = useToast();
  const { prefillFromCorrection } = useReportDraft();
  const [nick, setNick] = useState('');
  const [code, setCode] = useState('');
  const [result, setResult] = useState<Result | null>(null);
  const [mpLabel, setMpLabel] = useState<string | null>(null);
  const [posting, setPosting] = useState(false);
  const editorRef = useRef<HTMLTextAreaElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);

  const lineCount = useMemo(() => Math.max(20, code.split('\n').length), [code]);
  const passed = useMemo(() => new Set(REQUIRED_TAGS.filter((r) => r.check(code)).map((r) => r.key)), [code]);

  const changeCode = (value: string) => {
    setCode(value);
    if (result) setResult(null); // mudou o código: precisa analisar de novo
  };
  const analyze = () => {
    if (!code.trim()) return;
    const missing = findMissingTags(code);
    setResult({ approved: missing.length === 0, missing });
  };
  const clear = () => {
    setNick('');
    setCode('');
    setResult(null);
    editorRef.current?.focus();
  };
  const paste = async () => {
    try {
      changeCode(await navigator.clipboard.readText());
    } catch {
      toast('error', 'Bloqueado', 'Cole manualmente (Ctrl+V).');
      editorRef.current?.focus();
    }
  };

  const requireNick = () => {
    if (nick.trim()) return true;
    toast('error', 'Erro', 'Preencha o nickname do aluno.');
    return false;
  };

  const postReport = () => {
    if (!result || !requireNick()) return;
    prefillFromCorrection({ nick: nick.trim(), approved: result.approved, comments: reportReasons(result.approved, result.missing) });
    navigate('reports');
  };

  const postForum = async () => {
    if (!result || !requireNick()) return;
    setPosting(true);
    try {
      await postToForumTopic(
        FORUM_REPORT_TOPIC_ID,
        forumActivityReport({ professor: user.nickname, student: nick, approved: result.approved, motive: forumMotive(result.approved, result.missing), bbcode: code }),
      );
      toast('success', 'Sucesso', 'Postagem realizada com sucesso!');
    } catch (e) {
      toast('error', 'Erro', `Erro ao postar: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setPosting(false);
    }
  };

  const sendMp = async () => {
    if (!result) return;
    if (!nick.trim()) return toast('error', 'Erro', 'Informe o nickname.');
    const recipients = splitNicks(nick);
    if (recipients.length === 0) return;
    setMpLabel('Enviando...');
    try {
      const body = activityResultMessage(result.approved, mpMotives(result.approved, result.missing));
      const { sent, failed } = await sendBulkPrivateMessages(recipients, result.approved ? MP_SUBJECT_APPROVAL : MP_SUBJECT_REPROVAL, body, ANTI_SPAM_SECONDS, setMpLabel);
      if (sent.length > 0) toast('success', 'Relatório', `Enviado para ${sent.length}.${failed.length ? ` Falha em: ${failed.join(', ')}.` : ''}`);
      else toast('error', 'Erro', 'Falha total no envio.');
    } finally {
      setMpLabel(null);
    }
  };

  return (
    <div className="animate-fade-up">
      <PageHeader art={ART.correction} eyebrow="Ferramentas" title="Ferramenta de Correção" description="Verificação do BBCode da atividade de Administração e Tecnologia do Fórum." />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        {/* Editor */}
        <div className="space-y-4">
          <div className="overflow-hidden rounded-2xl border border-olive-800 bg-[#0d120e] shadow-lift">
            <div className="flex items-center gap-3 border-b border-white/5 bg-[#131a14] px-4 py-2.5">
              <div className="flex gap-1.5">
                <span className="size-3 rounded-full bg-red-500/80" />
                <span className="size-3 rounded-full bg-gold-400/80" />
                <span className="size-3 rounded-full bg-emerald-500/80" />
              </div>
              <span className="font-mono text-xs text-white/40">atividade.bbcode</span>
              <div className="ml-auto flex gap-1">
                <button onClick={paste} className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-white/60 transition hover:bg-white/5 hover:text-white" title="Colar da área de transferência">
                  <ClipboardPaste className="size-3.5" /> Colar
                </button>
                <button onClick={clear} className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-white/60 transition hover:bg-red-500/10 hover:text-red-400" title="Limpar editor">
                  <Trash2 className="size-3.5" /> Limpar
                </button>
              </div>
            </div>
            <div className="relative flex h-[420px] md:h-[520px]">
              <div ref={gutterRef} aria-hidden className="no-scrollbar w-12 shrink-0 overflow-hidden border-r border-white/5 bg-[#0b0f0c] py-4 text-right font-mono text-xs leading-6 text-white/20 select-none">
                {Array.from({ length: lineCount }, (_, i) => (
                  <div key={i} className="pr-3">
                    {i + 1}
                  </div>
                ))}
              </div>
              <textarea
                ref={editorRef}
                value={code}
                onChange={(e) => changeCode(e.target.value)}
                onScroll={(e) => gutterRef.current && (gutterRef.current.scrollTop = e.currentTarget.scrollTop)}
                spellCheck={false}
                placeholder="// Cole o código BBCode da atividade aqui..."
                className="flex-1 resize-none bg-transparent px-4 py-4 font-mono text-[13px] leading-6 whitespace-pre text-emerald-100/90 caret-gold-400 outline-none placeholder:text-white/20"
                aria-label="Código BBCode da atividade"
              />
            </div>
            <div className="flex justify-between border-t border-white/5 bg-[#131a14] px-4 py-1.5 font-mono text-[10px] tracking-wider text-white/30 uppercase">
              <span>UTF-8 · BBCode</span>
              <span>
                Ln {code.split('\n').length}, Col {code.length}
              </span>
            </div>
          </div>

          <Card className="flex flex-col gap-3 p-4 sm:flex-row sm:items-end">
            <div className="flex-1">
              <Label htmlFor="corr-nick">Nickname do aluno</Label>
              <Input id="corr-nick" icon={<UserRound className="size-4" />} value={nick} onChange={(e) => setNick(e.target.value)} placeholder="Ex: Nick1 (ou Nick1 / Nick2 para MP)" autoComplete="off" spellCheck={false} />
            </div>
            {nick.trim() && (
              <Button variant="ghost" icon={<History className="size-4" />} onClick={() => navigate('consulta', splitNicks(nick)[0])}>
                Ver histórico
              </Button>
            )}
            <Button size="lg" icon={<ScanSearch className="size-4" />} onClick={analyze} disabled={!code.trim()}>
              Executar análise
            </Button>
          </Card>
        </div>

        {/* Resultado */}
        <div className="space-y-4">
          {result ? (
            <div className={cn('animate-fade-up overflow-hidden rounded-2xl border-2 bg-card shadow-lift', result.approved ? 'border-emerald-500' : 'border-red-500')}>
              <div className={cn('p-6 text-center text-white', result.approved ? 'bg-gradient-to-br from-emerald-500 to-emerald-700' : 'bg-gradient-to-br from-red-500 to-red-700')}>
                {result.approved ? <CircleCheck className="mx-auto size-12" /> : <CircleX className="mx-auto size-12" />}
                <p className="mt-2 font-display text-3xl font-bold tracking-wider">{result.approved ? 'APROVADO' : 'REPROVADO'}</p>
                <p className="text-[10px] font-bold tracking-[0.2em] text-white/70 uppercase">Status da verificação</p>
              </div>
              <div className="space-y-4 p-5">
                <p className="text-sm text-ink-2">{result.approved ? 'O código submetido atende integralmente aos padrões de formatação exigidos.' : 'Foram identificadas inconsistências estruturais no código submetido.'}</p>
                {!result.approved && result.missing.length > 0 && (
                  <div>
                    <p className="mb-2 text-[11px] font-bold tracking-[0.14em] text-red-600 uppercase dark:text-red-400">Ausência de:</p>
                    <div className="flex flex-wrap gap-1.5">
                      {result.missing.map((m) => (
                        <span key={m} className="rounded-lg bg-red-500/10 px-2 py-1 text-xs font-semibold text-red-700 ring-1 ring-red-500/20 dark:text-red-300">
                          {m}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                <div className="grid gap-2 pt-1">
                  <Button variant={result.approved ? 'success' : 'danger'} icon={<FileSignature className="size-4" />} onClick={postReport}>
                    {result.approved ? 'Postar aprovação' : 'Postar reprovação'}
                  </Button>
                  <Button variant="info" icon={<MessageSquareShare className="size-4" />} loading={posting} onClick={postForum}>
                    Postar no fórum
                  </Button>
                  <Button variant="secondary" icon={<Mail className="size-4" />} loading={!!mpLabel} onClick={sendMp}>
                    {mpLabel ?? (result.approved ? 'Enviar MP de aprovação' : 'Enviar MP de reprovação')}
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            <Card className="p-5">
              <p className="mb-1 font-display text-base font-semibold tracking-wide text-ink uppercase">Aguardando análise</p>
              <p className="text-sm text-ink-3">Cole o código ao lado. A lista abaixo acompanha em tempo real; clique em “Executar análise” para o veredito.</p>
            </Card>
          )}

          <Card className="p-5">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-[11px] font-bold tracking-[0.16em] text-ink-3 uppercase">Requisitos</p>
              <span className="text-xs font-semibold text-ink-3 tabular-nums">
                {passed.size}/{REQUIRED_TAGS.length}
              </span>
            </div>
            <div className="mb-4 h-1.5 overflow-hidden rounded-full bg-line">
              <div className={cn('h-full rounded-full transition-all duration-300', passed.size === REQUIRED_TAGS.length ? 'bg-emerald-500' : 'bg-gold-400')} style={{ width: `${(passed.size / REQUIRED_TAGS.length) * 100}%` }} />
            </div>
            <ul className="grid grid-cols-1 gap-1 sm:grid-cols-2 xl:grid-cols-1">
              {REQUIRED_TAGS.map((r) => {
                const ok = passed.has(r.key);
                return (
                  <li key={r.key} className="flex items-center gap-2.5 rounded-lg px-2 py-1.5">
                    {ok ? <CircleCheck className="size-4 shrink-0 text-emerald-500" /> : <CircleX className={cn('size-4 shrink-0', code ? 'text-red-400' : 'text-ink-3/50')} />}
                    <span className={cn('flex-1 text-sm', ok ? 'text-ink' : 'text-ink-3')}>{r.name}</span>
                    <code className="font-mono text-[10px] text-ink-3">{r.hint}</code>
                  </li>
                );
              })}
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}
