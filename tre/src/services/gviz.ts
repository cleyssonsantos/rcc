// Leitura das planilhas pela consulta "gviz" do Google (CSV, com CORS liberado).
// A consulta (tq) filtra no próprio Google, então só as linhas necessárias trafegam.
import { parseCSV } from '../lib/csv';

export interface SheetRef {
  id: string;
  tab: string;
}

/** Literal de texto para a consulta. null se o valor tiver os dois tipos de aspas. */
export function gvizString(value: string): string | null {
  if (!value.includes("'")) return `'${value}'`;
  if (!value.includes('"')) return `"${value}"`;
  return null;
}

/** Linhas da consulta, sem o cabeçalho. */
export async function queryRows(sheet: SheetRef, tq: string, signal?: AbortSignal): Promise<string[][]> {
  const url = `https://docs.google.com/spreadsheets/d/${encodeURIComponent(sheet.id)}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(sheet.tab)}&tq=${encodeURIComponent(tq)}&_=${Date.now()}`;
  const response = await fetch(url, { cache: 'no-store', signal: signal ?? AbortSignal.timeout(15_000) });
  if (!response.ok) throw new Error('Não foi possível consultar a planilha.');
  const text = await response.text();
  if (/^\s*</.test(text)) throw new Error('Não foi possível consultar a planilha.');
  return parseCSV(text).slice(1);
}

/**
 * Linhas em que a coluna `col` contém o nick (sem diferenciar maiúsculas). É um
 * pré-filtro: quem chama confere o nick exato. Com aspas dos dois tipos no nick,
 * cai para a aba inteira.
 */
export function rowsByNick(sheet: SheetRef, columns: string, col: string, nick: string, extra = ''): Promise<string[][]> {
  const literal = gvizString(nick.trim().toLowerCase());
  const where = literal ? ` where lower(${col}) contains ${literal}` : '';
  return queryRows(sheet, `select ${columns}${where}${extra}`);
}
