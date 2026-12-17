/** "a" | "a e b" | "a, b e c" */
export function joinPt(items: readonly string[]): string {
  if (items.length <= 1) return items[0] ?? '';
  return `${items.slice(0, -1).join(', ')} e ${items[items.length - 1]}`;
}

/** Lista de nicks separados por "/" (padrão usado em todo o painel). */
export function splitNicks(value: string): string[] {
  return value
    .split('/')
    .map((n) => n.trim())
    .filter((n) => n.length > 0);
}

export const normalizeKey = (value: unknown) => String(value ?? '').trim().toLowerCase();

export const sameNick = (a: unknown, b: unknown) => normalizeKey(a) !== '' && normalizeKey(a) === normalizeKey(b);

/** Sem acentos, espaços simples e minúsculas (comparação "frouxa" da central antiga). */
export const looseText = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
