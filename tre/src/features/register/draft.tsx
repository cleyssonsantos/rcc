// Rascunho do registro de aplicação, guardado na aba (sessionStorage): dá para ir
// e voltar entre o roteiro e o formulário, ou recarregar a página, sem perder nada.
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { CourseId } from '../../config';
import type { TreUser } from '../../hooks/useAuth';
import { splitNicks } from '../../lib/text';
import { allowedPlaces, type ApplicationData, type StudentResult, type Verdict, type YesNo } from './rules';
import { clearSubmission, getSubmission } from './submission';

export interface ApplicationDraft {
  course: CourseId;
  startTime: string;
  studentsText: string;
  watchedByTre2: YesNo;
  place: string;
  comments: string;
  /** resultado por aluno (chave: nick em minúsculas) */
  results: Record<string, { verdict: Verdict | ''; proof: string }>;
  /** de onde veio o pré-preenchimento (aviso no topo do formulário) */
  origin?: string;
}

const STORAGE_KEY = 'tre_draft';

export const emptyDraft = (): ApplicationDraft => ({
  course: 'CAS',
  startTime: '',
  studentsText: '',
  watchedByTre2: 'Não',
  place: '',
  comments: '',
  results: {},
});

function readStored(): ApplicationDraft {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    return raw ? { ...emptyDraft(), ...(JSON.parse(raw) as Partial<ApplicationDraft>) } : emptyDraft();
  } catch {
    return emptyDraft();
  }
}

/** Local escolhido some se deixar de ser permitido (mudou curso, nº de alunos ou TRE.2). */
function keepPlaceValid(d: ApplicationDraft): ApplicationDraft {
  const allowed = allowedPlaces(d.course, splitNicks(d.studentsText).length, d.watchedByTre2);
  return allowed.includes(d.place) ? d : { ...d, place: '' };
}

interface DraftContextValue {
  draft: ApplicationDraft;
  /** dados no formato da planilha (aplicador = nick logado no fórum) */
  data: ApplicationData;
  results: StudentResult[];
  update: (patch: Partial<ApplicationDraft>) => void;
  setResult: (name: string, patch: Partial<{ verdict: Verdict | ''; proof: string }>) => void;
  reset: () => void;
  prefillFromLesson: (course: CourseId, startTime: string) => void;
  addStudent: (nick: string) => void;
}

const DraftContext = createContext<DraftContextValue | null>(null);

export function DraftProvider({ user, children }: { user: TreUser; children: ReactNode }) {
  const [draft, setDraft] = useState<ApplicationDraft>(readStored);

  useEffect(() => {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
    } catch {
      /* armazenamento indisponível */
    }
  }, [draft]);

  const update = useCallback((patch: Partial<ApplicationDraft>) => setDraft((d) => keepPlaceValid({ ...d, ...patch })), []);
  const setResult = useCallback<DraftContextValue['setResult']>((name, patch) => {
    const key = name.toLowerCase();
    setDraft((d) => {
      const cur = d.results[key] ?? { verdict: '', proof: '' };
      const next = { ...cur, ...patch };
      if (next.verdict !== 'Caiu') next.proof = '';
      return { ...d, results: { ...d.results, [key]: next } };
    });
  }, []);
  const reset = useCallback(() => setDraft(emptyDraft()), []);

  const prefillFromLesson = useCallback((course: CourseId, startTime: string) => {
    // Registro anterior já confirmado: libera o formulário para a nova aula.
    if (getSubmission().phase === 'done') clearSubmission();
    setDraft((d) => {
      // Mesma aula em andamento: mantém alunos e resultados já digitados.
      const same = d.course === course && d.startTime === startTime;
      return keepPlaceValid(same ? { ...d, origin: `Aula aplicada: ${course}` } : { ...emptyDraft(), course, startTime, origin: `Aula aplicada: ${course}` });
    });
  }, []);

  const addStudent = useCallback((nick: string) => {
    setDraft((d) => {
      const list = splitNicks(d.studentsText);
      if (list.some((n) => n.toLowerCase() === nick.toLowerCase())) return d;
      return keepPlaceValid({ ...d, studentsText: [...list, nick].join(' / ') });
    });
  }, []);

  const students = useMemo(() => splitNicks(draft.studentsText), [draft.studentsText]);
  const data = useMemo<ApplicationData>(
    () => ({
      applicator: user.nickname,
      course: draft.course,
      startTime: draft.startTime,
      students,
      place: draft.place,
      watchedByTre2: draft.watchedByTre2,
      comments: draft.comments,
    }),
    [user.nickname, draft.course, draft.startTime, students, draft.place, draft.watchedByTre2, draft.comments],
  );
  const results = useMemo<StudentResult[]>(
    () => students.map((name) => ({ name, verdict: draft.results[name.toLowerCase()]?.verdict ?? '', proof: draft.results[name.toLowerCase()]?.proof ?? '' })),
    [students, draft.results],
  );

  const value = useMemo(
    () => ({ draft, data, results, update, setResult, reset, prefillFromLesson, addStudent }),
    [draft, data, results, update, setResult, reset, prefillFromLesson, addStudent],
  );
  return <DraftContext.Provider value={value}>{children}</DraftContext.Provider>;
}

export function useDraft() {
  const ctx = useContext(DraftContext);
  if (!ctx) throw new Error('useDraft fora do DraftProvider');
  return ctx;
}
