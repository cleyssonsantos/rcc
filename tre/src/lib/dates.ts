const TZ = 'America/Sao_Paulo';
const pad = (n: number | string) => String(n).padStart(2, '0');

function brtParts(date: Date) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '00';
  return { year: get('year'), month: get('month'), day: get('day'), hour: get('hour'), minute: get('minute'), second: get('second') };
}

/** Valor para <input type="datetime-local"> no horário de Brasília (yyyy-mm-ddThh:mm). */
export function toBRTInputValue(date: Date = new Date()): string {
  const p = brtParts(date);
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}

/** "aaaa-mm-ddThh:mm:ss" no horário de Brasília (campo postedAt da central antiga). */
export function brtLocalIso(date: Date = new Date()): string {
  const p = brtParts(date);
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:${p.second}`;
}

/** Valor de <input type="datetime-local"> (horário de Brasília) -> milissegundos. NaN se inválido. */
export const brtInputToMs = (value: string) => Date.parse(`${value}-03:00`);

/** Carimbo de data/hora da postagem, igual ao painel antigo: "dd/mm/aaaa hh:mm:ss" (BRT). */
export function brtTimestamp(date: Date = new Date()): string {
  const p = brtParts(date);
  return `${p.day}/${p.month}/${p.year} ${p.hour}:${p.minute}:${p.second}`;
}

/** "2026-03-13T15:00" -> "13/03/2026 15:00" ; sem "T" -> "-" */
export function inputValueToPtBR(value: string): string {
  if (!value || !value.includes('T')) return '-';
  const [datePart, timePart] = value.split('T');
  const [year, month, day] = datePart.split('-');
  return `${day}/${month}/${year} ${timePart}`;
}

/** Lê "dd/mm/aaaa hh:mm:ss" das planilhas. */
export function parseSheetDate(value: string): Date | null {
  try {
    const [datePart, timePart] = (value || '').split(' ');
    if (!datePart) return null;
    const [day, month, year] = datePart.split('/');
    const [hour, minute, second] = timePart ? timePart.split(':') : ['00', '00', '00'];
    const d = new Date(Number(year), Number(month) - 1, Number(day), Number(hour), Number(minute), Number(second || 0));
    return Number.isNaN(d.getTime()) ? null : d;
  } catch {
    return null;
  }
}

const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

/** Formato da Consulta de Aulas: "13 mar 2026 15:00". */
export function formatShortDate(value: unknown): string {
  if (!value) return 'Data não informada';
  if (value instanceof Date) {
    return `${pad(value.getDate())} ${MONTHS[value.getMonth()]} ${value.getFullYear()} ${pad(value.getHours())}:${pad(value.getMinutes())}`;
  }
  const m = String(value).match(/^(\d{2})\/(\d{2})\/(\d{4}) (\d{2}):(\d{2})/);
  if (m) {
    const [, d, mo, y, h, mi] = m;
    return `${d} ${MONTHS[Number(mo) - 1]} ${y} ${h}:${mi}`;
  }
  return String(value);
}

export function greeting(date: Date = new Date()): string {
  const h = Number(brtParts(date).hour);
  if (h < 12) return 'Bom dia';
  if (h < 18) return 'Boa tarde';
  return 'Boa noite';
}
