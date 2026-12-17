// SÓ EM DEV (npm run dev) E NA DEMONSTRAÇÃO (npm run build:demo). Nunca entra no build do fórum.
//
//   ?as=Nick        finge que você está logado no fórum com esse nick
//   &live=1         os envios (registro e retificação) vão de verdade para as planilhas
//   &fail=X         simula falhas: count (planilha fora antes do envio), send (envio cai),
//                   confirm (a linha nunca aparece). Ex.: &fail=confirm
//
// Sem live=1, os POSTs para os Apps Scripts ficam no Dev Outbox e uma linha falsa é
// acrescentada às consultas da planilha, para a confirmação funcionar como no real.
// As leituras (planilha, ranking) sempre usam os dados reais.
// Na demonstração entra como "Visitante" (ou ?as=Nick) e live=1 é ignorado.
import { APPLICATIONS_MACRO_URL, RECTIFICATION_MACRO_URL, SHEETS } from '../config';

export interface OutboxItem {
  id: number;
  at: Date;
  kind: 'sheet' | 'rect';
  title: string;
  body: string;
}

export const OUTBOX_EVENT = 'tre:dev-outbox';
const outbox: OutboxItem[] = [];
let nextId = 1;
export const getOutbox = (): readonly OutboxItem[] => outbox;
export function clearOutbox() {
  outbox.length = 0;
  window.dispatchEvent(new Event(OUTBOX_EVENT));
}
function record(kind: OutboxItem['kind'], title: string, body: string) {
  outbox.unshift({ id: nextId++, at: new Date(), kind, title, body });
  window.dispatchEvent(new Event(OUTBOX_EVENT));
  console.log(`%c[DEV OUTBOX] ${kind}: ${title}`, 'color:#fbbf24;font-weight:bold', '\n' + body);
}

export const IS_DEMO = import.meta.env.MODE === 'demo';
const qs = new URLSearchParams(location.search);
const nick = qs.get('as') || (IS_DEMO ? 'Visitante' : null);
const live = !IS_DEMO && qs.get('live') === '1';
const fail = new Set((qs.get('fail') || '').split(',').map((v) => v.trim().toLowerCase()));

if (nick) {
  console.log(`%c[DEV LOGIN] entrando como ${nick}${live ? ' (MODO LIVE)' : ''}`, 'color:#fbbf24;font-weight:bold');
  try {
    localStorage.setItem('tre_user', JSON.stringify({ nickname: nick }));
  } catch {
    /* ignore */
  }
}

// ---------- linhas falsas acrescentadas às consultas gviz ----------
const fakeRows: Record<string, string[][]> = { [SHEETS.applications.id]: [], [SHEETS.rectifications.id]: [] };

/** "2026-12-17T14:05[:ss]" -> "17/12/2026 14:05:ss" (formato da planilha) */
const sheetDate = (iso: string) => {
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?/);
  return m ? `${m[3]}/${m[2]}/${m[1]} ${m[4]}:${m[5]}:${m[6] ?? '00'}` : iso;
};
const csvLine = (row: string[]) => row.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',');

interface AppPayload {
  postedAt: string;
  applicator: string;
  course: string;
  startTime: string;
  students: string[];
  place: string;
  watchedByTre2: string;
  comments: string;
  verdicts: { name: string; verdict: string; proof: string }[];
}
interface RectPayload {
  postedAt: string;
  applicator: string;
  sheet: string;
  row: string;
  error: string;
  correction: string;
}

const applicationRow = (p: AppPayload) => [
  sheetDate(p.postedAt),
  p.applicator,
  p.course,
  sheetDate(p.startTime),
  p.place,
  p.students.join(' / '),
  ...p.verdicts.map((v) => v.verdict),
  p.watchedByTre2,
  p.comments,
  p.verdicts.map((v) => v.proof).filter(Boolean).join(' '),
];
const rectificationRow = (p: RectPayload) => [sheetDate(p.postedAt), p.applicator, p.sheet, p.row, p.error, p.correction];

/** Linhas falsas que passam no filtro "where lower(X) contains 'v'" da consulta. */
function matchingFakes(sheetId: string, tq: string): string[][] {
  const rows = fakeRows[sheetId] ?? [];
  const m = tq.match(/where lower\(([A-Z])\) contains (['"])(.*?)\2/i);
  if (!m) return rows;
  const idx = m[1].toUpperCase().charCodeAt(0) - 65;
  return rows.filter((r) => (r[idx] ?? '').toLowerCase().includes(m[3]));
}

const html = (body: string) => new Response(body, { status: 200, headers: { 'Content-Type': 'text/html' } });
const delay = <T,>(value: T, ms = 400) => new Promise<T>((r) => setTimeout(() => r(value), ms));
const pretty = (body: unknown) => {
  try {
    return JSON.stringify(JSON.parse(String(body)), null, 2);
  } catch {
    return String(body ?? '');
  }
};

const realFetch = window.fetch.bind(window);
window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
  const method = (init?.method || 'GET').toUpperCase();
  let parsed: URL | null = null;
  try {
    parsed = new URL(url, location.href);
  } catch {
    /* ignore */
  }

  if (nick && parsed?.pathname === '/forum') return html(`<script>_userdata["username"]="${nick}";</script>`);

  if (!live) {
    if (method === 'POST' && url.startsWith(APPLICATIONS_MACRO_URL)) {
      if (fail.has('send')) throw new TypeError('Failed to fetch (simulado)');
      const body = pretty(init?.body);
      const p = JSON.parse(String(init?.body)) as AppPayload;
      record('sheet', `Registro: ${p.course} · ${p.students.join(' / ')}`, body);
      if (!fail.has('confirm')) fakeRows[SHEETS.applications.id].unshift(applicationRow(p));
      return delay(new Response(null, { status: 200 }), 900);
    }
    if (method === 'POST' && url.startsWith(RECTIFICATION_MACRO_URL)) {
      if (fail.has('send')) throw new TypeError('Failed to fetch (simulado)');
      const p = JSON.parse(String(init?.body)) as RectPayload;
      record('rect', `Retificação: linha ${p.row}`, pretty(init?.body));
      if (!fail.has('confirm')) fakeRows[SHEETS.rectifications.id].unshift(rectificationRow(p));
      return delay(new Response(null, { status: 200 }), 900);
    }
    const gviz = parsed && parsed.hostname === 'docs.google.com' && parsed.pathname.match(/\/spreadsheets\/d\/([^/]+)\/gviz\/tq$/);
    if (gviz) {
      if (fail.has('count')) return delay(new Response('<html>erro simulado</html>', { status: 200 }));
      const fakes = matchingFakes(gviz[1], parsed!.searchParams.get('tq') ?? '');
      if (fakes.length) {
        const response = await realFetch(input, init);
        if (!response.ok) return response;
        const text = await response.text();
        const nl = text.indexOf('\n');
        const header = nl === -1 ? text : text.slice(0, nl);
        const rest = nl === -1 ? '' : text.slice(nl + 1);
        return new Response([header, ...fakes.map(csvLine), rest].filter(Boolean).join('\n'), { status: 200, headers: { 'Content-Type': 'text/csv' } });
      }
    }
  }

  return realFetch(input, init);
};
