// Ministério dos Treinadores: quem recebe por MP as propostas sigilosas.
// Vem da planilha configurada em MINISTRY_SHEET (leitura pública "gviz"), ou da lista fixa.
import { MINISTRY_FALLBACK, MINISTRY_SHEET } from '../config';
import { parseCSV } from '../lib/csv';

export interface MinistryMember {
  nick: string;
  role?: string;
}

/** Linhas do CSV (sem o cabeçalho) → membros: nick na coluna A, cargo na B. */
export function parseMinistry(csv: string): MinistryMember[] {
  const seen = new Set<string>();
  const out: MinistryMember[] = [];
  for (const row of parseCSV(csv).slice(1)) {
    const nick = (row[0] ?? '').trim();
    if (!nick || /\s/.test(nick) || seen.has(nick.toLowerCase())) continue;
    seen.add(nick.toLowerCase());
    out.push({ nick, role: (row[1] ?? '').trim() || undefined });
  }
  return out;
}

export async function fetchMinistry(): Promise<MinistryMember[]> {
  if (!MINISTRY_SHEET.id) return MINISTRY_FALLBACK;
  const url = `https://docs.google.com/spreadsheets/d/${encodeURIComponent(MINISTRY_SHEET.id)}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(MINISTRY_SHEET.tab)}&_=${Date.now()}`;
  const response = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(15_000) });
  const text = response.ok ? await response.text() : '';
  if (!text || /^\s*</.test(text)) {
    if (MINISTRY_FALLBACK.length) return MINISTRY_FALLBACK;
    throw new Error('Não foi possível ler a planilha do Ministério dos Treinadores.');
  }
  return parseMinistry(text);
}
