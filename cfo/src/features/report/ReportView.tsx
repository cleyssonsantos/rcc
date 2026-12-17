import { useMemo, useState } from 'react';
import { CalendarClock, Check, CircleCheck, CircleX, Eraser, History, Info, Send, UserPlus, Users, X } from 'lucide-react';
import { ANTI_SPAM_SECONDS, ART, CLASSES, CLASS_TYPES_FEEDBACK, type LessonId } from '../../config';
import type { ViewProps } from '../../views';
import { postToSheet } from '../../services/macro';
import { sendBulkPrivateMessages } from '../../services/forum';
import { MP_SUBJECT_REPROVAL, unsatisfactoryActivityMessage } from '../../templates';
import { splitNicks } from '../../lib/text';
import { cn } from '../../lib/cn';
import { useToast } from '../../hooks/useToasts';
import { Button } from '../../components/ui/Button';
import { Avatar, Badge, Card, EmptyState, Input, Label, PageHeader, Segmented, Textarea } from '../../components/ui/primitives';
import { useReportDraft } from './draft';
import { buildSheetPayload, defaultScore, isValidScore, studentsWithoutActivity, type Verdict } from './payload';

export default function ReportView({ user, navigate }: ViewProps) {
  const toast = useToast();
  const { draft, update, reset } = useReportDraft();
  const [sending, setSending] = useState<string | null>(null);
  const [lastPosted, setLastPosted] = useState<{ count: number; lesson: string; at: Date } | null>(null);

  const type = CLASS_TYPES_FEEDBACK.find((t) => t.id === draft.typeId) ?? CLASS_TYPES_FEEDBACK[0];
  const isAdmin = type.id === 'admin';
  const isActivity = isAdmin && draft.isAdminActivity;
  const students = useMemo(() => [...new Set(splitNicks(draft.studentsText))], [draft.studentsText]);

  // Valor efetivo de cada aluno: o que foi digitado ou o padrão vindo da aula/correção.
  const verdictOf = (s: string) => (draft.verdicts[s] ?? draft.defaultVerdict ?? 'Aprovado') as Verdict;
  const scoreOf = (s: string) => draft.scores[s] ?? draft.defaultScore ?? defaultScore(isActivity);
  const commentOf = (s: string) => draft.comments[s] ?? draft.defaultComment ?? '';

  const approvedCount = students.filter((s) => verdictOf(s) === 'Aprovado').length;

  const selectType = (id: LessonId) => {
    if (id === draft.typeId) return;
    // Igual ao antigo: trocar a disciplina zera as notas (cada aula tem nota máxima própria).
    update({ typeId: id, scores: {}, defaultScore: undefined, isAdminActivity: id === 'admin' ? draft.isAdminActivity : false });
  };
  const setActivity = (activity: boolean) => {
    if (activity === draft.isAdminActivity) return;
    update({ isAdminActivity: activity, scores: {}, defaultScore: undefined });
  };
  const setVerdict = (s: string, v: Verdict) => update((d) => ({ verdicts: { ...d.verdicts, [s]: v } }));
  const setComment = (s: string, v: string) => update((d) => ({ comments: { ...d.comments, [s]: v } }));
  const setScore = (s: string, v: string) => {
    if (!isActivity) {
      if (isValidScore(v, type.maxScore)) update((d) => ({ scores: { ...d.scores, [s]: v } }));
      return;
    }
    // Atividade de ADM: "Não" reprova e "Sim" aprova automaticamente.
    update((d) => ({ scores: { ...d.scores, [s]: v }, verdicts: { ...d.verdicts, [s]: v === 'Não' ? 'Reprovado' : 'Aprovado' } }));
  };
  const removeStudent = (s: string) => update({ studentsText: students.filter((x) => x !== s).join(' / ') });

  const submit = async () => {
    if (students.length === 0) return toast('error', 'Erro', 'Adicione alunos antes de enviar.');
    setSending('Enviando para a planilha...');
    const scores = Object.fromEntries(students.map((s) => [s, scoreOf(s)]));
    try {
      await postToSheet(
        buildSheetPayload({
          students,
          verdicts: Object.fromEntries(students.map((s) => [s, verdictOf(s)])),
          scores,
          comments: Object.fromEntries(students.map((s) => [s, commentOf(s)])),
          isAdminActivity: isActivity,
          type,
          professor: user.nickname,
          startTime: draft.startTime,
        }),
      );
    } catch {
      setSending(null);
      return toast('error', 'Erro', 'Falha ao enviar para a planilha. Tente novamente.');
    }

    // Atividade de ADM: quem não enviou recebe a MP de atividade insatisfatória.
    let mpMessage = '';
    const failed = isActivity ? studentsWithoutActivity(students, scores) : [];
    if (failed.length > 0) {
      const result = await sendBulkPrivateMessages(failed, MP_SUBJECT_REPROVAL, unsatisfactoryActivityMessage(), ANTI_SPAM_SECONDS, setSending);
      mpMessage = ` | ${result.sent.length} MP(s) enviada(s).`;
      if (result.failed.length > 0) mpMessage += ` Falha em ${result.failed.length}.`;
    }
    toast('success', 'Sucesso', `Dados postados na planilha.${mpMessage}`, 7000);
    setLastPosted({ count: students.length, lesson: type.name, at: new Date() });
    update({ studentsText: '', verdicts: {}, scores: {}, comments: {}, defaultVerdict: undefined, defaultScore: undefined, defaultComment: undefined, origin: undefined });
    setSending(null);
  };

  return (
    <div className="animate-fade-up">
      <PageHeader art={ART.report} eyebrow="Módulo II" title="Formulário de Postagem" description="Registre o resultado da aula: tudo vai direto para a planilha do CFO." />

      {draft.origin && (
        <div className="mb-6 flex items-center gap-3 rounded-2xl border border-gold-400/40 bg-gold-400/10 px-4 py-3 text-sm text-ink-2">
          <Info className="size-4 shrink-0 text-gold-500" />
          <span className="flex-1">
            Pré-preenchido · <strong className="font-semibold text-ink">{draft.origin}</strong>
          </span>
          <button onClick={() => update({ origin: undefined })} className="rounded-lg p-1 text-ink-3 hover:bg-sunken hover:text-ink" aria-label="Dispensar">
            <X className="size-4" />
          </button>
        </div>
      )}
      {lastPosted && (
        <div className="mb-6 flex items-center gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-800 dark:text-emerald-200">
          <CircleCheck className="size-4 shrink-0" />
          <span className="flex-1">
            {lastPosted.count} aluno(s) de <strong className="font-semibold">{lastPosted.lesson}</strong> postado(s) às {lastPosted.at.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}.
          </span>
          <button onClick={() => navigate('history')} className="text-xs font-semibold underline-offset-2 hover:underline">
            Ver no relatório
          </button>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
        {/* Dados da aula */}
        <Card className="h-fit space-y-6 p-5 md:p-6 lg:sticky lg:top-24">
          <div>
            <Label>Disciplina</Label>
            <div className="grid gap-2" role="radiogroup">
              {CLASSES.map((c) => {
                const active = c.id === type.id;
                return (
                  <button
                    key={c.id}
                    role="radio"
                    aria-checked={active}
                    onClick={() => selectType(c.id)}
                    className={cn(
                      'flex items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition',
                      active ? 'border-brand-500 bg-brand-50 ring-4 ring-brand-500/10 dark:border-brand-600 dark:bg-brand-950/50' : 'border-line bg-sunken/60 hover:border-line-strong hover:bg-sunken',
                    )}
                  >
                    <img src={c.icon} alt="" className="size-8 shrink-0 object-contain" />
                    <span className={cn('flex-1 text-sm font-semibold', active ? 'text-brand-800 dark:text-brand-200' : 'text-ink-2')}>{c.name}</span>
                    <span className={cn('grid size-5 place-items-center rounded-full border', active ? 'border-brand-600 bg-brand-600 text-white' : 'border-line-strong')}>{active && <Check className="size-3" strokeWidth={3} />}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {isAdmin && (
            <div className="animate-fade-in">
              <Label>Tipo de registro</Label>
              <Segmented
                className="w-full [&>button]:flex-1"
                value={isActivity ? 'atividade' : 'aula'}
                onChange={(v) => setActivity(v === 'atividade')}
                options={[
                  { value: 'aula', label: 'Aula' },
                  { value: 'atividade', label: 'Atividade' },
                ]}
              />
            </div>
          )}

          <div>
            <Label htmlFor="report-start">Início da aula (Brasília)</Label>
            <Input id="report-start" type="datetime-local" icon={<CalendarClock className="size-4" />} value={draft.startTime} onChange={(e) => update({ startTime: e.target.value })} disabled={isActivity} className="[color-scheme:light] dark:[color-scheme:dark]" />
            {isActivity && <p className="mt-1.5 text-xs text-ink-3">Atividades vão para a planilha sem horário de início.</p>}
          </div>

          <div>
            <Label htmlFor="report-students">Alunos</Label>
            <Input id="report-students" icon={<UserPlus className="size-4" />} value={draft.studentsText} onChange={(e) => update({ studentsText: e.target.value })} placeholder="Ex: Nick1 / Nick2 / Nick3" autoComplete="off" spellCheck={false} />
            <p className="mt-1.5 text-xs text-ink-3">
              Separe os nicks com <strong className="text-ink-2">/</strong>.
            </p>
          </div>
        </Card>

        {/* Alunos */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-lg font-semibold tracking-wide text-ink uppercase">
              <Users className="size-5 text-brand-600 dark:text-brand-400" /> Avaliação individual
            </h2>
            {students.length > 0 && <Badge tone="brand">{students.length} aluno(s)</Badge>}
          </div>

          {students.length === 0 ? (
            <EmptyState icon={<Users className="size-6" />} title="Nenhum aluno adicionado" description="Digite os nicks no campo “Alunos” para avaliar cada um aqui." className="bg-card/50" />
          ) : (
            students.map((s) => {
              const verdict = verdictOf(s);
              const score = scoreOf(s);
              const approved = verdict === 'Aprovado';
              return (
                <Card key={s} className={cn('relative overflow-hidden p-4 md:p-5', 'before:absolute before:inset-y-0 before:left-0 before:w-1', approved ? 'before:bg-emerald-500' : 'before:bg-red-500')}>
                  <div className="flex flex-wrap items-center gap-3">
                    <Avatar nick={s} size={48} />
                    <div className="min-w-0 flex-1">
                      <p className="text-[10px] font-bold tracking-[0.16em] text-ink-3 uppercase">Aluno(a)</p>
                      <p className="truncate font-display text-lg font-semibold tracking-wide text-ink uppercase">{s}</p>
                    </div>
                    <Button variant="ghost" size="sm" icon={<History className="size-4" />} onClick={() => navigate('consulta', s)}>
                      Ver histórico
                    </Button>
                    <Segmented
                      size="sm"
                      value={verdict}
                      onChange={(v) => setVerdict(s, v)}
                      options={[
                        { value: 'Aprovado', label: <><CircleCheck className="size-3.5" /> Aprovado</>, activeClass: 'bg-emerald-600 text-white shadow-sm' },
                        { value: 'Reprovado', label: <><CircleX className="size-3.5" /> Reprovado</>, activeClass: 'bg-red-600 text-white shadow-sm' },
                      ]}
                    />
                    <button onClick={() => removeStudent(s)} className="rounded-lg p-1.5 text-ink-3 transition hover:bg-red-500/10 hover:text-red-600" title="Remover aluno" aria-label={`Remover ${s}`}>
                      <X className="size-4" />
                    </button>
                  </div>
                  <div className="mt-4 grid gap-4 sm:grid-cols-[160px_minmax(0,1fr)]">
                    <div>
                      <Label>{isActivity ? 'Enviou a atividade?' : 'Pontuação'}</Label>
                      {isActivity ? (
                        <Segmented
                          className="w-full [&>button]:flex-1"
                          value={score === 'Não' ? 'Não' : 'Sim'}
                          onChange={(v) => setScore(s, v)}
                          options={[
                            { value: 'Sim', label: 'Sim', activeClass: 'bg-emerald-600 text-white shadow-sm' },
                            { value: 'Não', label: 'Não', activeClass: 'bg-red-600 text-white shadow-sm' },
                          ]}
                        />
                      ) : (
                        <div className="relative">
                          <Input inputMode="numeric" value={score} onChange={(e) => setScore(s, e.target.value.trim())} placeholder="0" className="pr-12 text-center font-semibold tabular-nums" aria-label={`Pontuação de ${s}`} />
                          <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs font-semibold text-ink-3">/ {type.maxScore}</span>
                        </div>
                      )}
                    </div>
                    <div>
                      <Label>Observações</Label>
                      <Textarea rows={2} value={commentOf(s)} onChange={(e) => setComment(s, e.target.value)} placeholder="Digite observações relevantes..." className="min-h-11 resize-y px-3.5 py-2.5 leading-relaxed" />
                    </div>
                  </div>
                </Card>
              );
            })
          )}
        </div>
      </div>

      {/* Barra de ações */}
      <div className="sticky bottom-0 z-30 -mx-4 mt-8 border-t border-line bg-card/90 backdrop-blur-xl md:-mx-8">
        <div className="flex items-center gap-3 px-4 py-3 md:px-8">
          <div className="hidden min-w-0 flex-1 items-center gap-2 text-sm text-ink-3 sm:flex">
            {sending ? (
              <span className="truncate font-medium text-ink-2">{sending}</span>
            ) : students.length > 0 ? (
              <>
                <span className="font-semibold text-ink">{students.length} aluno(s)</span>
                <span>·</span>
                <span className="text-emerald-600 dark:text-emerald-400">{approvedCount} aprovado(s)</span>
                <span>·</span>
                <span className="text-red-600 dark:text-red-400">{students.length - approvedCount} reprovado(s)</span>
              </>
            ) : (
              <span>{type.name}</span>
            )}
          </div>
          <Button variant="secondary" icon={<Eraser className="size-4" />} onClick={reset} disabled={!!sending} className="ml-auto sm:ml-0">
            Limpar
          </Button>
          <Button size="lg" icon={<Send className="size-4" />} loading={!!sending} disabled={students.length === 0} onClick={submit}>
            Postar na planilha
          </Button>
        </div>
      </div>
    </div>
  );
}
