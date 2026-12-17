// Registros de aplicação (planilha dos Treinadores, aba "Respostas") e ranking.
import { APPLICATIONS_MACRO_URL, SHEETS, type CourseId } from '../config';
import { countApplicationMatches, type ApplicationData, type StudentResult, buildApplicationPayload } from '../features/register/rules';
import { parseSheetDate } from '../lib/dates';
import { sameNick } from '../lib/text';
import { gvizString, queryRows, rowsByNick } from './gviz';

// A..L = DATA/HORA, TREINADOR, CURSO, INÍCIO, LOCAL, ALUNO, RESULTADO 1-3, TUTORIA, COMENTÁRIOS, ANEXOS
const COLUMNS = 'A,B,C,D,E,F,G,H,I,J,K,L';

export interface StudentOutcome {
  name: string;
  result: string;
}

export interface ApplicationRecord {
  postedAt: string;
  ts: number;
  trainer: string;
  course: CourseId | string;
  start: string;
  place: string;
  students: StudentOutcome[];
  tutoring: string;
  comments: string;
  attachments: string;
}

export function rowToRecord(row: string[]): ApplicationRecord {
  const names = (row[5] ?? '').split('/').map((n) => n.trim()).filter(Boolean);
  const results = [row[6], row[7], row[8]].map((r) => (r ?? '').trim());
  return {
    postedAt: row[0] ?? '',
    ts: parseSheetDate(row[0] ?? '')?.getTime() ?? 0,
    trainer: (row[1] ?? '').trim(),
    course: (row[2] ?? '').trim(),
    start: row[3] ?? '',
    place: row[4] ?? '',
    students: names.map((name, i) => ({ name, result: results[i] || '—' })),
    tutoring: row[9] ?? '',
    comments: row[10] ?? '',
    attachments: row[11] ?? '',
  };
}

export const RECORDS_TTL = 2 * 60_000;

// Chaves do cache (o envio de um registro marca todas como velhas).
export const trainerRecordsKey = (nick: string) => `records:${nick.trim().toLowerCase()}`;
export const RECENT_KEY = 'recent:300';
export const RANKING_KEY = 'ranking';
export const studentRecordsKey = (nick: string) => `student:${nick.trim().toLowerCase()}`;

/** Todas as aplicações de um treinador (mais recentes primeiro). */
export async function fetchTrainerRecords(nick: string): Promise<ApplicationRecord[]> {
  const rows = await rowsByNick(SHEETS.applications, COLUMNS, 'B', nick, ' order by A desc');
  return rows.map(rowToRecord).filter((r) => sameNick(r.trainer, nick));
}

/** As últimas aplicações de todos os treinadores. */
export async function fetchRecentRecords(limit = 300): Promise<ApplicationRecord[]> {
  const rows = await queryRows(SHEETS.applications, `select ${COLUMNS} order by A desc limit ${limit}`);
  return rows.map(rowToRecord);
}

/** Aplicações em que o nick aparece como aluno. */
export async function fetchStudentRecords(nick: string): Promise<ApplicationRecord[]> {
  const literal = gvizString(nick.trim().toLowerCase());
  const where = literal ? ` where lower(F) contains ${literal}` : '';
  const rows = await queryRows(SHEETS.applications, `select ${COLUMNS}${where} order by A desc limit 200`);
  return rows.map(rowToRecord).filter((r) => r.students.some((s) => sameNick(s.name, nick)));
}

// ---------- Registro ----------
type MatchKeys = Pick<ApplicationData, 'applicator' | 'course' | 'place' | 'students'>;

/** Quantas linhas do treinador já batem com esta aplicação. */
export async function countMatches(d: MatchKeys): Promise<number> {
  const rows = await rowsByNick(SHEETS.applications, COLUMNS, 'B', d.applicator);
  return countApplicationMatches(rows, d);
}

export async function postApplication(d: ApplicationData, results: StudentResult[]): Promise<void> {
  await fetch(APPLICATIONS_MACRO_URL, {
    method: 'POST',
    mode: 'no-cors',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(buildApplicationPayload(d, results)),
    signal: AbortSignal.timeout(60_000),
  });
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Espera a nova linha aparecer na planilha (até ~25s). */
export async function waitForNewRow(d: MatchKeys, before: number): Promise<boolean> {
  await sleep(1500);
  for (let i = 0; i < 10; i++) {
    if ((await countMatches(d)) > before) return true;
    if (i < 9) await sleep(2500);
  }
  return false;
}

// ---------- Ranking ----------
export interface RankingEntry {
  oficial: string;
  cas: number;
  cfs: number;
  total: number;
  pontuacao: number;
}

const isEntry = (v: unknown): v is RankingEntry => {
  if (typeof v !== 'object' || v === null) return false;
  const x = v as Record<string, unknown>;
  return (
    typeof x.oficial === 'string' &&
    x.oficial.trim().length > 0 &&
    (['cas', 'cfs', 'total', 'pontuacao'] as const).every((k) => typeof x[k] === 'number' && Number.isFinite(x[k]) && (x[k] as number) >= 0)
  );
};

export async function fetchRanking(): Promise<RankingEntry[]> {
  const response = await fetch(APPLICATIONS_MACRO_URL, { redirect: 'follow', signal: AbortSignal.timeout(30_000) });
  if (!response.ok) throw new Error('Não foi possível consultar o ranking.');
  const json = (await response.json()) as { sucesso?: boolean; ranking?: unknown[] };
  if (json?.sucesso !== true || !Array.isArray(json.ranking) || !json.ranking.every(isEntry)) throw new Error('O ranking retornou uma resposta inválida.');
  return json.ranking as RankingEntry[];
}
