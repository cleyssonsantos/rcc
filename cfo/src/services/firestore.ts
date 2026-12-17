// Consulta de Aulas: leitura do Firestore via API REST (sem o SDK do Firebase).
// Mesmas consultas da página antiga, então usam os mesmos índices.
import { FIREBASE } from '../config';
import { normalizeKey } from '../lib/text';

type FsValue = Record<string, unknown>;

export function decodeValue(v: FsValue | undefined): unknown {
  if (!v) return undefined;
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return Number(v.doubleValue);
  if ('booleanValue' in v) return v.booleanValue;
  if ('timestampValue' in v) return new Date(String(v.timestampValue));
  if ('nullValue' in v) return null;
  if ('referenceValue' in v) return v.referenceValue;
  if ('geoPointValue' in v) return v.geoPointValue;
  if ('mapValue' in v) return decodeFields((v.mapValue as { fields?: Record<string, FsValue> }).fields);
  if ('arrayValue' in v) return ((v.arrayValue as { values?: FsValue[] }).values ?? []).map(decodeValue);
  return undefined;
}

export function decodeFields(fields: Record<string, FsValue> | undefined): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, val] of Object.entries(fields ?? {})) out[k] = decodeValue(val);
  return out;
}

async function runQuery(collection: string, field: string, value: string, orderField: string, limit = 200) {
  const url = `https://firestore.googleapis.com/v1/projects/${FIREBASE.projectId}/databases/(default)/documents:runQuery?key=${FIREBASE.apiKey}`;
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId: collection }],
        where: { fieldFilter: { field: { fieldPath: field }, op: 'EQUAL', value: { stringValue: value } } },
        orderBy: [{ field: { fieldPath: orderField }, direction: 'DESCENDING' }],
        limit,
      },
    }),
  });
  if (!response.ok) throw new Error(`Firestore HTTP ${response.status}`);
  const rows = (await response.json()) as { document?: { fields?: Record<string, FsValue> } }[];
  return rows.filter((r) => r.document).map((r) => decodeFields(r.document!.fields));
}

export interface Attendance {
  className: string;
  date: unknown;
  professor: string;
  type: string;
  status: string;
  comments: string;
}

export interface Evaluation {
  date: unknown;
  evaluator: string;
  result: string;
  resultKey: string;
}

const str = (v: unknown) => (v === undefined || v === null ? '' : String(v));

export function toAttendance(d: Record<string, unknown>): Attendance {
  return {
    className: str(d.class),
    date: d.classDate || d.date,
    professor: str(d.professor),
    type: str(d.type).trim(),
    status: str(d.status).trim(),
    comments: str(d.comments).trim(),
  };
}

export function toEvaluation(d: Record<string, unknown>): Evaluation {
  return { date: d.evaluationDate || d.date, evaluator: str(d.evaluator), result: str(d.result), resultKey: str(d.resultKey) };
}

export interface StudentRecord {
  key: string;
  attendances: Attendance[];
  evaluations: Evaluation[];
}

export async function fetchStudentRecord(nick: string): Promise<StudentRecord> {
  const key = normalizeKey(nick);
  const [att, ev] = await Promise.all([
    runQuery('classAttendances', 'studentKey', key, 'classDate'),
    runQuery('evaluations', 'evaluatedKey', key, 'evaluationDate'),
  ]);
  return { key, attendances: att.map(toAttendance), evaluations: ev.map(toEvaluation) };
}

export const attendanceTone = (status: string): 'approved' | 'failed' | 'none' =>
  !status ? 'none' : status.toLowerCase().includes('aprovado') ? 'approved' : 'failed';

export const evaluationTone = (resultKey: string): 'approved' | 'failed' | 'unknown' =>
  resultKey === 'aprovado' ? 'approved' : resultKey === 'reprovado' ? 'failed' : 'unknown';
