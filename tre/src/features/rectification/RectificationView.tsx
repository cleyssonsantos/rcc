import { useState, type FormEvent } from 'react';
import { CircleAlert, Clock4, ExternalLink, FilePenLine, FileSpreadsheet, Lock, Send, Check, RotateCcw } from 'lucide-react';
import { RECTIFICATION_SHEET_LABEL, SHEETS } from '../../config';
import type { ViewProps } from '../../views';
import { submitRectification } from '../../services/rectifications';
import { Button, ButtonLink } from '../../components/ui/Button';
import { Avatar, Card, CardHeader, Input, Label, PageHeader, Textarea } from '../../components/ui/primitives';
import { validateRectification } from './rules';

export default function RectificationView({ user }: ViewProps) {
  const [row, setRow] = useState('');
  const [error, setError] = useState('');
  const [correction, setCorrection] = useState('');
  const [messages, setMessages] = useState<string[]>([]);
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (sending || done) return;
    const d = { applicator: user.nickname, row, error, correction };
    const errors = validateRectification(d);
    setMessages(errors);
    if (errors.length) return;
    setSending(true);
    try {
      await submitRectification(d);
      setDone(true);
    } catch (err) {
      setMessages([err instanceof Error ? err.message : 'Não foi possível enviar a solicitação. Confira a planilha de retificações antes de reenviar.']);
    } finally {
      setSending(false);
    }
  };

  const restart = () => {
    setRow('');
    setError('');
    setCorrection('');
    setMessages([]);
    setDone(false);
  };

  return (
    <div className="animate-fade-up">
      <PageHeader
        icon={<FilePenLine />}
        eyebrow="Aplicação"
        title="Retificações"
        description="Solicite a correção de um registro de treinamento."
        actions={
          <>
            <ButtonLink href={SHEETS.applications.url} size="sm" icon={<FileSpreadsheet className="size-4" />}>
              Planilha de aplicações
            </ButtonLink>
            <ButtonLink href={SHEETS.rectifications.url} size="sm" icon={<ExternalLink className="size-4" />}>
              Planilha de retificações
            </ButtonLink>
          </>
        }
      />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        {done ? (
          <Card className="flex flex-col items-center gap-3 p-10 text-center">
            <span className="grid size-16 place-items-center rounded-full bg-emerald-500 text-white shadow-[0_0_0_8px_rgba(16,185,129,0.15)]">
              <Check className="size-8" strokeWidth={3} />
            </span>
            <h2 className="font-display text-xl font-semibold tracking-wide text-ink uppercase">Solicitação confirmada na planilha.</h2>
            <p className="max-w-md text-sm text-ink-3">Sua retificação foi registrada para análise. O registro original não é alterado automaticamente.</p>
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              <ButtonLink href={SHEETS.rectifications.url} icon={<ExternalLink className="size-4" />}>
                Abrir planilha de retificações
              </ButtonLink>
              <Button icon={<RotateCcw className="size-4" />} onClick={restart}>
                Nova solicitação
              </Button>
            </div>
          </Card>
        ) : (
          <form onSubmit={submit} noValidate>
            <Card>
              <CardHeader icon={<FilePenLine className="size-5" />} title="Dados da retificação" subtitle="A solicitação informa o que precisa ser corrigido; ela não altera o registro original automaticamente." />
              <fieldset disabled={sending} className="grid gap-5 p-5 md:grid-cols-2">
                <div>
                  <Label>Aplicador(a)</Label>
                  <div className="flex h-11 items-center gap-2.5 rounded-xl border border-line bg-sunken pr-3 pl-1.5">
                    <Avatar nick={user.nickname} size={32} className="rounded-lg" />
                    <span className="min-w-0 flex-1 truncate text-sm font-semibold text-ink">{user.nickname}</span>
                    <Lock className="size-4 text-ink-3" />
                  </div>
                </div>
                <div>
                  <Label htmlFor="rect-sheet">Planilha/página</Label>
                  <Input id="rect-sheet" readOnly value={RECTIFICATION_SHEET_LABEL} className="text-ink-2" />
                </div>
                <div className="md:col-span-2">
                  <Label htmlFor="rect-row">Linha da planilha</Label>
                  <Input
                    id="rect-row"
                    inputMode="numeric"
                    pattern="[1-9][0-9]*"
                    placeholder="Ex.: 100"
                    value={row}
                    onChange={(e) => setRow(e.target.value.replace(/\D/g, ''))}
                    className="max-w-[200px]"
                  />
                  <p className="mt-1.5 text-[11px] text-ink-3">
                    Informe o número da linha do registro que precisa de correção.{' '}
                    <a href={SHEETS.applications.url} target="_blank" rel="noopener noreferrer" className="font-semibold text-brand-700 hover:underline dark:text-brand-400">
                      Abrir planilha de aplicações ↗
                    </a>
                  </p>
                </div>
                <div>
                  <Label htmlFor="rect-error">Erro</Label>
                  <Textarea id="rect-error" rows={4} value={error} onChange={(e) => setError(e.target.value)} placeholder="Descreva o erro no registro" />
                  <p className="mt-1.5 text-[11px] text-ink-3">Ex.: Registrei o aluno como reprovado.</p>
                </div>
                <div>
                  <Label htmlFor="rect-correction">Correção solicitada</Label>
                  <Textarea id="rect-correction" rows={4} value={correction} onChange={(e) => setCorrection(e.target.value)} placeholder="Descreva como o registro deve ficar" />
                  <p className="mt-1.5 text-[11px] text-ink-3">Ex.: Alterar o resultado do aluno para aprovado.</p>
                </div>
              </fieldset>
              <div className="space-y-3 border-t border-line p-5">
                {messages.length > 0 && (
                  <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
                    <p className="mb-1 flex items-center gap-1.5 font-bold">
                      <CircleAlert className="size-4" /> Confira antes de continuar
                    </p>
                    <ul className="space-y-1">
                      {messages.flatMap((m) => m.split('\n')).map((m) => (
                        <li key={m}>{m}</li>
                      ))}
                    </ul>
                  </div>
                )}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs text-ink-3" role="status" aria-live="polite">
                    {sending ? 'Enviando e conferindo na planilha… Aguarde.' : 'A confirmação na planilha leva alguns segundos.'}
                  </p>
                  <Button type="submit" loading={sending} icon={<Send className="size-4" />}>
                    Enviar solicitação
                  </Button>
                </div>
              </div>
            </Card>
          </form>
        )}

        <aside className="space-y-4">
          <Card className="p-5">
            <div className="mb-2 flex items-center gap-2 text-brand-700 dark:text-brand-400">
              <Clock4 className="size-5" />
              <p className="font-display text-sm font-semibold tracking-wide uppercase">Prazo de 48 horas</p>
            </div>
            <p className="text-sm leading-relaxed text-ink-2">
              Caso tenha cometido um erro ao postar um treinamento básico, deverá postar a retificação do erro em até 48 horas. O descumprimento dessa normativa poderá resultar em punições.
            </p>
          </Card>
          <Card className="p-5 text-sm text-ink-2">
            <p className="mb-2 font-display text-sm font-semibold tracking-wide text-ink uppercase">Como achar a linha</p>
            <ol className="list-decimal space-y-1.5 pl-4 text-xs text-ink-3">
              <li>Abra a planilha de aplicações.</li>
              <li>Procure seu registro (data, curso e alunos).</li>
              <li>O número da linha fica na coluna cinza, à esquerda.</li>
            </ol>
          </Card>
        </aside>
      </div>
    </div>
  );
}
