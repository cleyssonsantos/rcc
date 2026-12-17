import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { CircleHelp, ClipboardPlus, RefreshCw, Search, UserSearch } from 'lucide-react';
import { COURSE_IDS, COURSES, MAX_STUDENTS, habboBody } from '../../config';
import type { ViewProps } from '../../views';
import { useCachedQuery } from '../../services/cache';
import { fetchStudentRecords, RECORDS_TTL, studentRecordsKey } from '../../services/applications';
import { formatShortDate } from '../../lib/dates';
import { cn } from '../../lib/cn';
import { Button } from '../../components/ui/Button';
import { Card, EmptyState, Input, Kbd, PageHeader } from '../../components/ui/primitives';
import { useToast } from '../../hooks/useToasts';
import { useDraft } from '../register/draft';
import { ListSkeleton, LoadError, RecordsList, ResultBadge } from '../applications/records';
import { courseStatus } from '../applications/stats';

export default function ConsultaView({ param, navigate }: ViewProps) {
  const nick = (param ?? '').trim();
  const [query, setQuery] = useState(nick);
  useEffect(() => setQuery(nick), [nick]);

  const result = useCachedQuery(nick ? studentRecordsKey(nick) : null, () => fetchStudentRecords(nick), { ttl: RECORDS_TTL });
  const records = useMemo(() => result.data ?? [], [result.data]);
  const { data: draftData, addStudent } = useDraft();
  const toast = useToast();

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (q) navigate('consulta', q);
  };

  const inDraft = draftData.students.some((s) => s.toLowerCase() === nick.toLowerCase());
  const draftFull = draftData.students.length >= MAX_STUDENTS;
  const addToDraft = () => {
    addStudent(nick);
    toast('success', 'Aluno adicionado', `${nick} entrou no registro de aplicação em andamento.`);
  };

  return (
    <div className="animate-fade-up">
      <PageHeader icon={<UserSearch />} eyebrow="Acompanhamento" title="Consultar Aluno" description="Veja os treinamentos (CAS e CFS) que um policial já fez com a companhia." />

      <form onSubmit={submit} className="mb-6 flex gap-2">
        <div className="flex-1">
          <Input icon={<Search className="size-4" />} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Nick do aluno no Habbo" aria-label="Nick do aluno" autoFocus={!nick} spellCheck={false} />
        </div>
        <Button type="submit" icon={<Search className="size-4" />}>
          Consultar
        </Button>
      </form>

      {!nick ? (
        <EmptyState
          icon={<UserSearch className="size-6" />}
          title="Digite o nick do aluno"
          description={
            <>
              Também dá para buscar pelo campo do topo (<Kbd>Ctrl</Kbd> + <Kbd>K</Kbd>) ou clicando no nome de um aluno nas listas de aplicações.
            </>
          }
          className="bg-card/50"
        />
      ) : (
        <div className="space-y-6">
          <Card className="overflow-hidden">
            <div className="flex flex-col gap-5 p-5 md:flex-row md:items-center">
              <div className="flex items-center gap-4">
                <div className="military-grid relative grid h-28 w-24 shrink-0 place-items-end overflow-hidden rounded-2xl bg-carbon-900">
                  <div className="absolute inset-0 bg-gradient-to-b from-brand-700/40 to-carbon-950/60" />
                  <img src={habboBody(nick)} alt="" className="relative h-[110px] w-auto max-w-none" onError={(e) => (e.currentTarget.style.display = 'none')} />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-bold tracking-[0.16em] text-ink-3 uppercase">Aluno consultado</p>
                  <h2 className="truncate font-display text-2xl font-semibold tracking-wide text-ink">{nick}</h2>
                  <p className="text-xs text-ink-3">{result.loading ? 'Consultando a planilha…' : `${records.length} aplicação(ões) encontrada(s)`}</p>
                </div>
              </div>

              <div className="grid flex-1 gap-3 sm:grid-cols-2">
                {COURSE_IDS.map((id) => {
                  const st = result.data ? courseStatus(records, nick, id) : null;
                  const approved = st?.result.toLowerCase().startsWith('aprov');
                  return (
                    <div key={id} className={cn('rounded-xl border p-3.5', approved ? 'border-emerald-200 bg-emerald-50/60 dark:border-emerald-900 dark:bg-emerald-950/20' : 'border-line bg-sunken/60')}>
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-display text-sm font-semibold tracking-wider text-ink">{id}</p>
                        {result.loading ? <span className="text-xs text-ink-3">…</span> : st ? <ResultBadge result={st.result} /> : <span className="text-[11px] font-semibold text-ink-3">Não consta</span>}
                      </div>
                      <p className="mt-1 truncate text-[11px] text-ink-3">{st ? `${formatShortDate(st.postedAt)} · por ${st.trainer}` : COURSES[id].name}</p>
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-sunken/40 px-5 py-3">
              <p className="flex items-center gap-1.5 text-xs text-ink-3">
                <CircleHelp className="size-3.5" /> Mostra o que foi registrado pela central (planilha atual dos Treinadores).
              </p>
              <div className="flex gap-2">
                <Button variant="ghost" size="sm" icon={<RefreshCw className={cn('size-4', result.refreshing && 'animate-spin')} />} onClick={() => void result.refresh()}>
                  Atualizar
                </Button>
                <Button size="sm" icon={<ClipboardPlus className="size-4" />} disabled={inDraft || draftFull} onClick={addToDraft} title={draftFull ? 'O registro em andamento já tem 3 alunos.' : undefined}>
                  {inDraft ? 'Já está no registro' : 'Adicionar ao registro'}
                </Button>
              </div>
            </div>
          </Card>

          {result.loading ? (
            <ListSkeleton rows={4} />
          ) : result.error ? (
            <LoadError onRetry={() => void result.refresh()} />
          ) : (
            <RecordsList
              records={records}
              highlight={nick}
              onStudent={(n) => navigate('consulta', n)}
              empty={{ title: 'Nenhum treinamento encontrado.', description: `Não há registros com ${nick} como aluno na planilha. Confira se o nick está exatamente igual ao do Habbo.` }}
            />
          )}
        </div>
      )}
    </div>
  );
}
