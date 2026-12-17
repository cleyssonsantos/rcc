// Regras da solicitação de retificação (mesmas da central antiga).
import { RECTIFICATION_SHEET_LABEL } from '../../config';
import { brtLocalIso } from '../../lib/dates';
import { looseText } from '../../lib/text';

export interface RectificationData {
  applicator: string;
  row: string;
  error: string;
  correction: string;
}

export function validateRectification(d: RectificationData): string[] {
  const errors: string[] = [];
  if (!d.applicator.trim()) errors.push('Informe o nickname do aplicador.');
  if (!/^[1-9]\d*$/.test(d.row.trim()) || !Number.isSafeInteger(Number(d.row))) errors.push('Informe um número inteiro positivo para a linha da planilha.');
  if (!d.error.trim()) errors.push('Descreva o erro no registro.');
  if (!d.correction.trim()) errors.push('Descreva a correção solicitada.');
  return errors;
}

/** Corpo enviado ao Apps Script de retificações (idêntico ao da central antiga). */
export function buildRectificationPayload(d: RectificationData, now = new Date()) {
  return {
    postedAt: brtLocalIso(now),
    applicator: d.applicator.trim(),
    sheet: RECTIFICATION_SHEET_LABEL,
    row: d.row.trim(),
    error: d.error.trim(),
    correction: d.correction.trim(),
  };
}

export function countRectificationMatches(rows: string[][], d: RectificationData): number {
  const needles = [d.applicator, RECTIFICATION_SHEET_LABEL, d.row, d.error, d.correction].map(looseText);
  return rows.filter((row) => {
    const hay = looseText(row.join(' '));
    return needles.every((n) => hay.includes(n));
  }).length;
}
