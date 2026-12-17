// Regras do registro de aplicação, portadas da central antiga com as mesmas
// mensagens. Tudo puro, para teste.
import { COURSES, MAX_STUDENTS, type CourseId } from '../../config';
import { brtInputToMs, brtLocalIso } from '../../lib/dates';
import { looseText } from '../../lib/text';

export type YesNo = 'Sim' | 'Não';
export type Verdict = 'Aprovado' | 'Reprovado' | 'Caiu';

/** Os mesmos campos (e na mesma ordem) que a central antiga mandava para a planilha. */
export interface ApplicationData {
  applicator: string;
  course: CourseId;
  /** datetime-local no horário de Brasília: "aaaa-mm-ddThh:mm" */
  startTime: string;
  students: string[];
  place: string;
  watchedByTre2: YesNo;
  comments: string;
}

export interface StudentResult {
  name: string;
  verdict: Verdict | '';
  proof: string;
}

export const TRAINING_ROOMS = Array.from({ length: 5 }, (_, i) => `Sala de Treinos ${i + 1}`);

/** Locais permitidos: CFS só nas salas de treinos; CAS coletivo/acompanhado também no cubículo; CAS individual nos corredores. */
export function allowedPlaces(course: CourseId, studentCount: number, watchedByTre2: YesNo): string[] {
  if (course === 'CFS') return TRAINING_ROOMS;
  if (studentCount > 1 || watchedByTre2 === 'Sim') return [...TRAINING_ROOMS, 'Cubículo do Batalhão Auxiliar'];
  return ['Centro de Instruções', 'Corredor Principal', 'Corredor dos Treinadores'];
}

export function placeHint(course: CourseId, studentCount: number, watchedByTre2: YesNo): string {
  if (course === 'CFS') return 'CFS: aplicação obrigatória nas Salas de Treinos 1 a 5.';
  if (studentCount > 1 || watchedByTre2 === 'Sim') return 'CAS coletivo ou acompanhado por TRE.2: salas de treinos ou Cubículo do Batalhão Auxiliar.';
  return 'CAS individual: Centro de Instruções, Corredor Principal ou Corredor dos Treinadores.';
}

/** Dados da aplicação (antes dos resultados). */
export function validateApplication(d: ApplicationData, now = Date.now()): string[] {
  const errors: string[] = [];
  if (!d.applicator.trim()) errors.push('Informe o nickname do aplicador.');
  if (!d.students.length || d.students.length > MAX_STUDENTS) errors.push('Informe de 1 a 3 alunos, separados por /.');
  const lower = d.students.map((s) => s.toLowerCase());
  if (new Set(lower).size !== lower.length) errors.push('Não repita o mesmo aluno.');
  if (lower.includes(d.applicator.toLowerCase())) errors.push('O aplicador não pode constar como aluno.');
  const start = brtInputToMs(d.startTime);
  if (!Number.isFinite(start) || start > now) errors.push('Informe um início válido, que não esteja no futuro.');
  if (!allowedPlaces(d.course, d.students.length, d.watchedByTre2).includes(d.place)) errors.push('Selecione um local permitido para esta aplicação.');
  return errors;
}

export const PROOF_PATTERN = /^https?:\/\/\S+$/i;

/** Duração mínima (minutos) desta aplicação. */
export function minimumMinutes(course: CourseId, results: StudentResult[]): number {
  const allFell = results.length > 0 && results.every((r) => r.verdict === 'Caiu');
  const [normal, fell] = COURSES[course].minMinutes;
  return allFell ? fell : normal;
}

/** Milissegundos que ainda faltam para poder registrar (0 = liberado). */
export function remainingMs(d: ApplicationData, results: StudentResult[], now = Date.now()): number {
  const start = brtInputToMs(d.startTime);
  if (!Number.isFinite(start)) return 0;
  return Math.max(0, minimumMinutes(d.course, results) * 60_000 - (now - start));
}

/** Resultado de cada aluno (e comprovação das quedas). */
export function validateResults(d: Pick<ApplicationData, 'students'>, results: StudentResult[]): string[] {
  const errors: string[] = [];
  if (results.length !== d.students.length || results.some((r, i) => r.name !== d.students[i] || !r.verdict)) errors.push('Selecione o resultado de cada aluno.');
  if (results.some((r) => r.verdict === 'Caiu' && !PROOF_PATTERN.test(r.proof))) errors.push('Informe um link válido de comprovação para cada queda.');
  return errors;
}

/** Mensagem da duração mínima ainda não cumprida (null = liberado). */
export function durationError(d: ApplicationData, results: StudentResult[], now = Date.now()): string | null {
  const min = minimumMinutes(d.course, results);
  const elapsed = now - brtInputToMs(d.startTime);
  if (!(elapsed < min * 60_000)) return null;
  return `Esta aplicação exige pelo menos ${min} minutos. Aguarde mais ${Math.ceil((min * 60_000 - elapsed) / 60_000)} minuto(s).`;
}

/** Tudo o que precisa estar certo para registrar. */
export function validateSubmission(d: ApplicationData, results: StudentResult[], now = Date.now()): string[] {
  const errors = [...validateApplication(d, now), ...validateResults(d, results)];
  const duration = durationError(d, results, now);
  if (duration) errors.push(duration);
  return errors;
}

/** Corpo enviado ao Apps Script (idêntico ao da central antiga). */
export function buildApplicationPayload(d: ApplicationData, results: StudentResult[], now = new Date()) {
  return {
    postedAt: brtLocalIso(now),
    applicator: d.applicator,
    course: d.course,
    startTime: d.startTime,
    students: d.students,
    place: d.place,
    watchedByTre2: d.watchedByTre2,
    comments: d.comments,
    verdicts: Array.from({ length: MAX_STUDENTS }, (_, i) => results[i] ?? { name: '', verdict: 'Não houve', proof: '' }),
  };
}

/** Quantas linhas da planilha batem com esta aplicação (para confirmar que a nova linha chegou). */
export function countApplicationMatches(rows: string[][], d: Pick<ApplicationData, 'applicator' | 'course' | 'place' | 'students'>): number {
  const needles = [d.applicator, d.course, d.place, ...d.students].map(looseText);
  return rows.filter((row) => {
    const hay = looseText(row.join(' '));
    return needles.every((n) => hay.includes(n));
  }).length;
}
