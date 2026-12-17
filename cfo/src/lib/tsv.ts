// Parser do TSV devolvido pelo Worker. Mantém EXATAMENTE a semântica do
// painel antigo (as planilhas foram montadas contando com ela):
// - divide em linhas por \r?\n ANTES de olhar aspas;
// - dentro da linha, TAB entre aspas não separa campo;
// - campo inteiro entre aspas perde as aspas externas e "" vira ".
export function parseTSVLine(text: string): string[] {
  const result: string[] = [];
  let start = 0;
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '"') inQuotes = !inQuotes;
    else if (ch === '\t' && !inQuotes) {
      result.push(unquote(text.substring(start, i)).trim());
      start = i + 1;
    }
  }
  result.push(unquote(text.substring(start)).trim());
  return result;
}

function unquote(field: string): string {
  if (field.startsWith('"') && field.endsWith('"')) {
    return field.substring(1, field.length - 1).replace(/""/g, '"');
  }
  return field;
}

export function parseTSV(text: string | null | undefined): string[][] {
  if (!text || text.trim() === '') return [];
  return text.split(/\r?\n/).map(parseTSVLine);
}
