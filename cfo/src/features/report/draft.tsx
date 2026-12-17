// Rascunho do Formulário de Postagem, guardado durante a sessão: dá para sair
// do formulário (ex.: consultar um aluno) e voltar sem perder o que foi digitado.
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import type { LessonId } from '../../config';
import { toBRTInputValue } from '../../lib/dates';
import type { Verdict } from './payload';

export interface ReportDraft {
  typeId: LessonId;
  isAdminActivity: boolean;
  startTime: string;
  studentsText: string;
  verdicts: Record<string, string>;
  scores: Record<string, string>;
  comments: Record<string, string>;
  /** valores iniciais para alunos ainda sem valor próprio (vindos da aula/correção) */
  defaultVerdict?: Verdict;
  defaultScore?: string;
  defaultComment?: string;
  origin?: string;
}

export const emptyDraft = (): ReportDraft => ({
  typeId: 'admin',
  isAdminActivity: false,
  startTime: toBRTInputValue(),
  studentsText: '',
  verdicts: {},
  scores: {},
  comments: {},
});

interface DraftContextValue {
  draft: ReportDraft;
  update: (patch: Partial<ReportDraft> | ((d: ReportDraft) => Partial<ReportDraft>)) => void;
  reset: () => void;
  prefillFromLesson: (lessonId: LessonId, lessonName: string, startedAt: Date) => void;
  prefillFromCorrection: (data: { nick: string; approved: boolean; comments: string }) => void;
}

const DraftContext = createContext<DraftContextValue | null>(null);

export function ReportDraftProvider({ children }: { children: ReactNode }) {
  const [draft, setDraft] = useState<ReportDraft>(emptyDraft);

  const update = useCallback<DraftContextValue['update']>((patch) => {
    setDraft((d) => ({ ...d, ...(typeof patch === 'function' ? patch(d) : patch) }));
  }, []);
  const reset = useCallback(() => setDraft(emptyDraft()), []);

  const prefillFromLesson = useCallback((lessonId: LessonId, lessonName: string, startedAt: Date) => {
    setDraft({ ...emptyDraft(), typeId: lessonId, startTime: toBRTInputValue(startedAt), origin: `Aula aplicada: ${lessonName}` });
  }, []);

  const prefillFromCorrection = useCallback((data: { nick: string; approved: boolean; comments: string }) => {
    setDraft({
      ...emptyDraft(),
      typeId: 'admin',
      isAdminActivity: true,
      studentsText: data.nick,
      defaultVerdict: data.approved ? 'Aprovado' : 'Reprovado',
      defaultScore: 'Sim',
      defaultComment: data.comments,
      origin: 'Resultado da Ferramenta de Correção',
    });
  }, []);

  const value = useMemo(() => ({ draft, update, reset, prefillFromLesson, prefillFromCorrection }), [draft, update, reset, prefillFromLesson, prefillFromCorrection]);
  return <DraftContext.Provider value={value}>{children}</DraftContext.Provider>;
}

export function useReportDraft() {
  const ctx = useContext(DraftContext);
  if (!ctx) throw new Error('useReportDraft fora do ReportDraftProvider');
  return ctx;
}
