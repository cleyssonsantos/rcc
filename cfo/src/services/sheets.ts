// Leitura das planilhas via Worker (TSV). Os parsers são puros para teste.
import { CLASSES, GID, WORKER_URL } from '../config';
import { parseTSV } from '../lib/tsv';
import { initProceduresToBlocks, parseRowsToBlocks, rowsToContentRows, type Block } from '../lib/blocks';
import { fetchCached } from './cache';

export async function fetchSheet(gid: string): Promise<string[][]> {
  if (!gid) throw new Error('GID ausente para requisição.');
  try {
    const response = await fetch(`${WORKER_URL}?gid=${gid}&format=tsv`, { method: 'GET', cache: 'no-store' });
    if (!response.ok) throw new Error(`Falha HTTP ${response.status}`);
    return parseTSV(await response.text());
  } catch (error) {
    console.error('Fetch Error Detail:', error);
    throw new Error('Erro ao buscar dados do Worker');
  }
}

// ---------- Autorização ----------
export interface CfoUser {
  nickname: string;
  role: string;
}

/** Coluna B (cargo na A) ou coluna D (cargo na C). */
export function findAuthorizedUser(rows: string[][], nickname: string): CfoUser | null {
  const normalized = nickname.toLowerCase().trim();
  for (const row of rows) {
    if (row.length >= 2) {
      const name = row[1];
      if (name && name.toLowerCase().trim() === normalized) return { nickname: name, role: row[0] };
    }
    if (row.length >= 4) {
      const special = row[3];
      if (special && special.toLowerCase().trim() === normalized) return { nickname: special, role: row[2] || 'Membro Especial' };
    }
  }
  return null;
}

export async function loginUser(nickname: string): Promise<CfoUser | null> {
  return findAuthorizedUser(await fetchSheet(GID.auth), nickname);
}

// ---------- Histórico ----------
export interface HistoryEntry {
  endTime: string;
  startTime: string;
  className: string;
  professor: string;
  students: string;
  verdict: string;
}

export function rowsToHistory(rows: string[][]): HistoryEntry[] {
  if (!rows || rows.length < 2) return [];
  return rows
    .slice(1)
    .map((row) => {
      let className = row[2] || '';
      const classType = row[3] || '';
      if (className === CLASSES[0].name && classType) className = `${className} - ${classType}`;
      return {
        endTime: row[0] || '',
        startTime: row[1] || '',
        className,
        professor: row[4] || '',
        students: row[5] || '',
        verdict: row[8] || '',
      };
    })
    .filter((e) => e.className !== '');
}

// Os carregadores abaixo NÃO guardam cache: quem chama usa useCachedQuery (chave + ttl),
// assim o "Atualizar" das telas busca de verdade.
export const HISTORY_TTL = 2 * 60_000;
export const fetchHistory = async () => rowsToHistory(await fetchSheet(GID.history));

// ---------- Ranking ----------
export interface Ranking {
  headers: string[];
  data: string[][];
}

export function rowsToRanking(rows: string[][]): Ranking {
  if (!rows || rows.length < 1) return { headers: [], data: [] };
  return { headers: rows[0].slice(0, 7), data: rows.slice(1).map((r) => r.slice(0, 7)) };
}

export const fetchRanking = async () => rowsToRanking(await fetchSheet(GID.ranking));

// ---------- Início ----------
export const rowsToSlides = (rows: string[][]) => rows.map((r) => r[0]).filter((url) => url && url.startsWith('http'));

export interface Notice {
  title: string;
  message: string;
}

export function rowsToNotice(rows: string[][]): Notice {
  if (rows.length >= 2) return { title: rows[1][0] || 'Aviso', message: rows[1][1] || '' };
  return { title: 'Sem avisos', message: '' };
}

export const fetchSlides = async () => rowsToSlides(await fetchSheet(GID.slideshow));
export const fetchNotice = async () => rowsToNotice(await fetchSheet(GID.notices));

// ---------- Conteúdo (aulas e manual) ----------
// Os Procedimentos Iniciais são comuns às 4 aulas: ficam num cache próprio para
// abrir a segunda aula sem baixá-los de novo.
const fetchInitBlocks = (force = false) =>
  fetchCached('init-procedures', async () => initProceduresToBlocks(await fetchSheet(GID.initProcedures)), { ttl: 5 * 60_000, force });

/** Roteiro da aula com os "Procedimentos Iniciais" no topo. */
export async function fetchLessonBlocks(gid: string, { force = false } = {}): Promise<Block[]> {
  const [rows, init] = await Promise.all([fetchSheet(gid), fetchInitBlocks(force)]);
  const blocks = [...init, ...parseRowsToBlocks(rowsToContentRows(rows), 'r')];
  // Demonstração: roteiros são sigilosos, o texto chega embaralhado (some do build do fórum).
  if (import.meta.env.MODE === 'demo') return (await import('../lib/demoMask')).maskBlocks(blocks);
  return blocks;
}

export const fetchManualBlocks = async () => parseRowsToBlocks(rowsToContentRows(await fetchSheet(GID.manual)), 'm');
