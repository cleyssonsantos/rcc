import { useEffect, useMemo } from 'react';
import {
  BookOpenText,
  CircleAlert,
  CircleCheck,
  ClipboardCheck,
  ClipboardList,
  Clock,
  ExternalLink,
  Lock,
  MapPin,
  MessageSquareText,
  RefreshCw,
  RotateCcw,
  Send,
  Sparkles,
  TriangleAlert,
  UserCheck,
  Users,
} from 'lucide-react';
import { COURSE_IDS, MAX_STUDENTS, SHEETS, type CourseId } from '../../config';
import type { ViewProps } from '../../views';
import { useNow } from '../../hooks/useNow';
import { brtInputToMs, toBRTInputValue } from '../../lib/dates';
import { cn } from '../../lib/cn';
import { Button, ButtonLink } from '../../components/ui/Button';
import { Avatar, Card, CardHeader, EmptyState, Input, Label, PageHeader, Segmented, Select, Textarea } from '../../components/ui/primitives';
import { useDraft } from './draft';
import { allowedPlaces, durationError, minimumMinutes, placeHint, remainingMs, validateApplication, validateResults, type Verdict, type YesNo } from './rules';
import { StudentsInput } from './StudentsInput';
import { SuccessCard } from './SuccessCard';
import { clearMessages, clearSubmission, recheckSubmission, submitApplication, useSubmission } from './submission';

const VERDICTS: { value: Verdict; label: string; activeClass: string }[] = [
  { value: 'Aprovado', label: 'Aprovado', activeClass: 'bg-emerald-600 text-white shadow-sm' },
  { value: 'Reprovado', label: 'Reprovado', activeClass: 'bg-red-600 text-white shadow-sm' },
  { value: 'Caiu', label: 'Caiu', activeClass: 'bg-amber-500 text-carbon-950 shadow-sm' },
];

const clock = (ms: number) => {
  const total = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
};

export default function RegisterView({ user, navigate }: ViewProps) {
  const { draft, data, results, update, setResult, reset } = useDraft();
  const submission = useSubmission();
  const { phase } = submission;
  const locked = phase !== 'idle';
  const now = useNow(1000, phase === 'idle');

  // Registro confirmado: o rascunho já foi para a planilha.
  useEffect(() => {
    if (phase === 'done') reset();
  }, [phase, reset]);

  const places = allowedPlaces(data.course, data.students.length, data.watchedByTre2);
  const formIssues = useMemo(() => [...validateApplication(data, now), ...validateResults(data, results)], [data, results, now]);
  const waitMs = remainingMs(data, results, now);
  const minMin = minimumMinutes(data.course, results);
  const startMs = brtInputToMs(data.startTime);
  const elapsed = Number.isFinite(startMs) ? now - startMs : NaN;
  const ready = formIssues.length === 0 && !durationError(data, results, now);
  const counts = {
    approved: results.filter((r) => r.verdict === 'Aprovado').length,
    rejected: results.filter((r) => r.verdict === 'Reprovado').length,
    fell: results.filter((r) => r.verdict === 'Caiu').length,
  };

  if (phase === 'done' && submission.snapshot) {
    return (
      <div className="animate-fade-up">
        <PageHeader icon={<ClipboardCheck />} eyebrow="Aplicação" title="Registrar Aplicação" />
        <SuccessCard
          snapshot={submission.snapshot}
          onHome={() => {
            clearSubmission();
            navigate('home');
          }}
          onAnother={() => {
            clearSubmission();
            navigate('classes');
          }}
        />
      </div>
    );
  }

  const edit = (patch: Parameters<typeof update>[0]) => {
    clearMessages();
    update(patch);
  };

  return (
    <div className="animate-fade-up">
      <PageHeader
        icon={<ClipboardCheck />}
        eyebrow="Aplicação"
        title="Registrar Aplicação"
        description="O registro vai para a planilha dos Treinadores e conta no ranking."
        actions={
          <ButtonLink href={SHEETS.applications.url} size="sm" icon={<ExternalLink className="size-4" />}>
            Conferir planilha
          </ButtonLink>
        }
      />

      {draft.origin && phase === 'idle' && (
        <div className="mb-6 flex flex-wrap items-center gap-3 rounded-2xl border border-brand-200 bg-brand-50 px-4 py-3 text-sm text-brand-800 dark:border-brand-900 dark:bg-brand-950/40 dark:text-brand-200">
          <Sparkles className="size-5 shrink-0" />
          <p className="min-w-0 flex-1">
            <strong>{draft.origin}.</strong> O curso e o horário de início já foram preenchidos pelo roteiro.
          </p>
          <Button size="sm" variant="secondary" icon={<BookOpenText className="size-4" />} onClick={() => navigate('classes', data.course.toLowerCase())}>
            Voltar ao roteiro
          </Button>
          <Button size="sm" variant="ghost" icon={<RotateCcw className="size-4" />} onClick={reset}>
            Limpar
          </Button>
        </div>
      )}

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <fieldset disabled={locked} className="min-w-0 space-y-6">
          <Card>
            <CardHeader icon={<ClipboardList className="size-5" />} title="Dados da aplicação" subtitle="Curso, horário, alunos e local" />
            <div className="grid gap-5 p-5 md:grid-cols-2">
              <div>
                <Label>Aplicador(a)</Label>
                <div className="flex h-11 items-center gap-2.5 rounded-xl border border-line bg-sunken pr-3 pl-1.5" title="O registro sai sempre no nick logado no fórum.">
                  <Avatar nick={user.nickname} size={32} className="rounded-lg" />
                  <span className="min-w-0 flex-1 truncate text-sm font-semibold text-ink">{user.nickname}</span>
                  <Lock className="size-4 text-ink-3" />
                </div>
                <p className="mt-1.5 text-[11px] text-ink-3">Nick do fórum, preenchido automaticamente.</p>
              </div>

              <div>
                <Label>Curso</Label>
                <Segmented<CourseId>
                  className="w-full [&>button]:flex-1"
                  value={data.course}
                  onChange={(course) => edit({ course })}
                  options={COURSE_IDS.map((id) => ({ value: id, label: id, activeClass: 'bg-brand-700 text-white shadow-sm dark:bg-brand-600' }))}
                />
                <p className="mt-1.5 text-[11px] text-ink-3">{data.course === 'CAS' ? 'Curso de Aprimoramento de Soldados' : 'Curso de Formação de Sargentos'}</p>
              </div>

              <div>
                <Label htmlFor="start">Início da aplicação</Label>
                <div className="flex gap-2">
                  <Input id="start" type="datetime-local" value={data.startTime} max={toBRTInputValue(new Date(now))} onChange={(e) => edit({ startTime: e.target.value })} />
                  <Button variant="secondary" onClick={() => edit({ startTime: toBRTInputValue() })} icon={<Clock className="size-4" />}>
                    Agora
                  </Button>
                </div>
                <p className="mt-1.5 text-[11px] text-ink-3">Horário de Brasília. Abrir o roteiro marca o início sozinho.</p>
              </div>

              <div>
                <Label>Acompanhado por TRE.2?</Label>
                <Segmented<YesNo>
                  className="w-full [&>button]:flex-1"
                  value={data.watchedByTre2}
                  onChange={(watchedByTre2) => edit({ watchedByTre2 })}
                  options={[
                    { value: 'Não', label: 'Não' },
                    { value: 'Sim', label: 'Sim', activeClass: 'bg-gold-400 text-carbon-950 shadow-sm' },
                  ]}
                />
                <p className="mt-1.5 text-[11px] text-ink-3">Tutoria: um TRE.2 acompanhou a aplicação.</p>
              </div>

              <div className="md:col-span-2">
                <Label htmlFor="students">
                  Alunos ({data.students.length}/{MAX_STUDENTS})
                </Label>
                <StudentsInput
                  students={data.students}
                  onChange={(list) => edit({ studentsText: list.join(' / ') })}
                  onHistory={(nick) => navigate('consulta', nick)}
                  disabled={locked}
                />
                <p className="mt-1.5 text-[11px] text-ink-3">Digite o nick e aperte Enter (ou /). Dá para colar "aluno1 / aluno2".</p>
              </div>

              <div className="md:col-span-2">
                <Label htmlFor="place">Local</Label>
                <Select id="place" icon={<MapPin className="size-4" />} value={data.place} onChange={(e) => edit({ place: e.target.value })}>
                  <option value="">Selecione o local</option>
                  {places.map((p) => (
                    <option key={p}>{p}</option>
                  ))}
                </Select>
                <p className="mt-1.5 text-[11px] text-ink-3">{placeHint(data.course, data.students.length, data.watchedByTre2)}</p>
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader icon={<UserCheck className="size-5" />} title="Resultado de cada aluno" subtitle="Selecione individualmente. Para quedas, informe a comprovação." />
            <div className="space-y-3 p-5">
              <aside className="flex gap-3 rounded-xl border border-gold-400/40 bg-gold-400/10 p-3.5 text-xs leading-relaxed text-ink-2">
                <TriangleAlert className="mt-0.5 size-4 shrink-0 text-gold-600 dark:text-gold-400" />
                <p>
                  A postagem de treinamentos básicos (cursos de aprimoramento de soldados e formação de sargentos) é obrigatória, tanto no fórum quanto no system, tendo um prazo de até 20 minutos após sua aplicação. Caso não seja cumprido, o responsável deverá contatar um ministro.
                </p>
              </aside>
              {results.length === 0 ? (
                <EmptyState icon={<Users className="size-6" />} title="Nenhum aluno ainda" description="Adicione os alunos em Dados da aplicação para definir o resultado." className="py-10" />
              ) : (
                results.map((r) => (
                  <div key={r.name.toLowerCase()} className="rounded-xl border border-line bg-sunken/50 p-3.5">
                    <div className="flex flex-wrap items-center gap-3">
                      <Avatar nick={r.name} size={40} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold text-ink">{r.name}</p>
                        <p className="text-[11px] text-ink-3">{r.verdict ? `Resultado: ${r.verdict}` : 'Resultado pendente'}</p>
                      </div>
                      <Segmented<Verdict> size="sm" value={r.verdict || undefined} onChange={(verdict) => setResult(r.name, { verdict })} options={VERDICTS} className="bg-card" />
                    </div>
                    {r.verdict === 'Caiu' && (
                      <div className="mt-3">
                        <Label htmlFor={`proof-${r.name}`}>Link de comprovação</Label>
                        <Input
                          id={`proof-${r.name}`}
                          type="url"
                          inputMode="url"
                          placeholder="https://… (print da queda)"
                          value={r.proof}
                          onChange={(e) => setResult(r.name, { proof: e.target.value.trim() })}
                          className={cn(r.proof && !/^https?:\/\/\S+$/i.test(r.proof) && 'border-red-400 dark:border-red-700')}
                        />
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </Card>

          <Card>
            <CardHeader icon={<MessageSquareText className="size-5" />} title="Comentários" subtitle="Opcional" />
            <div className="p-5">
              <Textarea rows={3} value={data.comments} onChange={(e) => edit({ comments: e.target.value })} placeholder="Observações relevantes sobre a aplicação" />
            </div>
          </Card>
        </fieldset>

        {/* Resumo e envio */}
        <aside className="space-y-4 xl:sticky xl:top-24">
          <Card className="overflow-hidden">
            <div className="military-grid relative bg-carbon-900 px-5 py-4 text-white">
              <div className="absolute inset-0 bg-gradient-to-br from-brand-700/50 to-carbon-950/70" />
              <div className="relative flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-bold tracking-[0.2em] text-gold-400 uppercase">Tempo de aula</p>
                  <p className="font-display text-3xl font-semibold tracking-wider tabular-nums">{Number.isFinite(elapsed) && elapsed >= 0 ? clock(elapsed) : '--:--'}</p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] font-bold tracking-[0.2em] text-white/60 uppercase">Mínimo</p>
                  <p className="font-display text-lg font-semibold">{minMin} min</p>
                </div>
              </div>
              <div className="relative mt-3 h-1.5 overflow-hidden rounded-full bg-white/10">
                <div
                  className={cn('h-full rounded-full transition-all duration-700', waitMs > 0 ? 'bg-gold-400' : 'bg-emerald-400')}
                  style={{ width: `${Number.isFinite(elapsed) ? Math.min(100, Math.max(0, (elapsed / (minMin * 60_000)) * 100)) : 0}%` }}
                />
              </div>
              <p className="relative mt-2 text-xs text-white/75">
                {!Number.isFinite(elapsed) ? 'Informe o horário de início.' : waitMs > 0 ? `Registro liberado em ${clock(waitMs)}.` : 'Duração mínima cumprida.'}
              </p>
            </div>

            <div className="grid grid-cols-3 divide-x divide-line border-b border-line text-center">
              {[
                { label: 'Aprovados', value: counts.approved, cls: 'text-emerald-600 dark:text-emerald-400' },
                { label: 'Reprovados', value: counts.rejected, cls: 'text-red-600 dark:text-red-400' },
                { label: 'Quedas', value: counts.fell, cls: 'text-amber-600 dark:text-amber-400' },
              ].map((c) => (
                <div key={c.label} className="py-3">
                  <p className={cn('font-display text-xl font-semibold', c.cls)}>{c.value}</p>
                  <p className="text-[10px] font-bold tracking-wider text-ink-3 uppercase">{c.label}</p>
                </div>
              ))}
            </div>

            <div className="space-y-4 p-5">
              {phase === 'idle' && (
                <div>
                  <p className="mb-2 text-[11px] font-bold tracking-[0.14em] text-ink-3 uppercase">Checklist</p>
                  {formIssues.length === 0 ? (
                    <p className="flex items-center gap-2 text-sm font-medium text-emerald-700 dark:text-emerald-400">
                      <CircleCheck className="size-4" /> Dados completos.
                    </p>
                  ) : (
                    <ul className="space-y-1.5">
                      {formIssues.map((m) => (
                        <li key={m} className="flex gap-2 text-xs text-ink-2">
                          <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-brand-500" />
                          {m}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              {submission.messages.length > 0 && (
                <div role="alert" className={cn('rounded-xl border p-3.5 text-xs leading-relaxed', phase === 'uncertain' ? 'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-900/20 dark:text-amber-200' : 'border-red-200 bg-red-50 text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200')}>
                  <p className="mb-1 flex items-center gap-1.5 font-bold">
                    <CircleAlert className="size-4" /> Confira antes de continuar
                  </p>
                  <ul className="space-y-1">
                    {submission.messages.map((m) => (
                      <li key={m}>{m}</li>
                    ))}
                  </ul>
                </div>
              )}

              {phase === 'idle' && (
                <Button size="lg" className="w-full" disabled={!ready} icon={<Send className="size-4" />} onClick={() => void submitApplication(data, results)}>
                  Registrar aplicação
                </Button>
              )}
              {(phase === 'sending' || phase === 'confirming') && (
                <div role="status" aria-live="polite">
                  <Button size="lg" className="w-full" loading>
                    {phase === 'sending' ? 'Enviando…' : 'Conferindo na planilha…'}
                  </Button>
                  <p className="mt-2 text-center text-xs text-ink-3">Aguarde. Isso pode levar alguns segundos.</p>
                </div>
              )}
              {phase === 'uncertain' && (
                <div className="space-y-2">
                  <Button size="lg" className="w-full" icon={<RefreshCw className="size-4" />} onClick={() => void recheckSubmission()}>
                    Consultar confirmação novamente
                  </Button>
                  <ButtonLink href={SHEETS.applications.url} className="w-full" icon={<ExternalLink className="size-4" />}>
                    Conferir planilha
                  </ButtonLink>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="w-full"
                    onClick={() => {
                      if (window.confirm('Já conferiu a planilha? O formulário volta a ficar editável e um novo envio cria outra linha.')) clearSubmission();
                    }}
                  >
                    Já conferi a planilha, voltar ao formulário
                  </Button>
                </div>
              )}
              <p className="text-[11px] leading-relaxed text-ink-3">O registro será enviado para a planilha atual dos Treinadores. Aguarde a confirmação antes de sair.</p>
            </div>
          </Card>
        </aside>
      </div>
    </div>
  );
}
