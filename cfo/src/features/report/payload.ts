// Monta as linhas enviadas à Macro. As CHAVES precisam bater com as colunas da
// planilha de respostas — não renomear.
import type { FeedbackType } from '../../config';
import { brtTimestamp, inputValueToPtBR } from '../../lib/dates';

export type Verdict = 'Aprovado' | 'Reprovado';

export interface ReportInput {
  students: string[];
  verdicts: Record<string, string | undefined>;
  scores: Record<string, string | undefined>;
  comments: Record<string, string | undefined>;
  isAdminActivity: boolean;
  type: FeedbackType;
  professor: string;
  startTime: string;
  now?: Date;
}

export const defaultScore = (isAdminActivity: boolean) => (isAdminActivity ? 'Sim' : '0');

export function buildSheetPayload(input: ReportInput): Record<string, string>[] {
  const postagem = brtTimestamp(input.now ?? new Date());
  const inicio = inputValueToPtBR(input.startTime);
  return input.students.map((student) => {
    const verdict = input.verdicts[student] || 'Aprovado';
    const scoreVal = input.scores[student] || defaultScore(input.isAdminActivity);
    const status = input.isAdminActivity ? (verdict === 'Aprovado' ? 'Aprovado na Atividade' : 'Reprovado na Atividade') : verdict;
    return {
      'Carimbo de data/hora': postagem,
      'Início': input.isAdminActivity ? '-' : inicio,
      'Aula aplicada': input.type.name,
      'Tipo': input.isAdminActivity ? 'Atividade' : 'Aula',
      'Professor(a)': input.professor,
      'Aluno(a)': student,
      'Envio da atividade': input.isAdminActivity ? scoreVal : ' ',
      'Comentários/Observações': input.comments[student] || '',
      'Status': status,
      'Pontuação': input.isAdminActivity ? '' : scoreVal,
    };
  });
}

/** Alunos da atividade de ADM que NÃO enviaram (recebem a MP de reprovação). */
export const studentsWithoutActivity = (students: string[], scores: Record<string, string | undefined>) =>
  students.filter((s) => (scores[s] || 'Sim') === 'Não');

/** Nota digitada é aceita? (vazio ou inteiro até a nota máxima) */
export const isValidScore = (value: string, maxScore: number) => value === '' || (/^\d+$/.test(value) && parseInt(value, 10) <= maxScore);
