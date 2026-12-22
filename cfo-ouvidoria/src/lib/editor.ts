// Operações de texto da barra de formatação. Funções puras: o componente aplica a edição
// com execCommand('insertText') quando disponível, para o Ctrl+Z continuar funcionando.

export interface TextEdit {
  /** trecho [from, to) do texto original que será substituído por `insert` */
  from: number;
  to: number;
  insert: string;
  /** seleção depois da edição */
  start: number;
  end: number;
}

/** Envolve a seleção com open/close; sem seleção, o cursor fica entre as tags. */
export function aroundEdit(text: string, start: number, end: number, open: string, close: string): TextEdit {
  const selected = text.slice(start, end);
  return {
    from: start,
    to: end,
    insert: open + selected + close,
    start: start + open.length,
    end: start + open.length + selected.length,
  };
}

/** Insere um trecho em linha própria (ex.: [hr], listas, tabelas). */
export function lineEdit(text: string, pos: number, snippet: string, cursorOffset = snippet.length): TextEdit {
  const prefix = pos > 0 && text[pos - 1] !== '\n' ? '\n' : '';
  const suffix = text[pos] === '\n' ? '' : '\n';
  const caret = cursorOffset === snippet.length ? snippet.length + suffix.length : cursorOffset;
  return { from: pos, to: pos, insert: prefix + snippet + suffix, start: pos + prefix.length + caret, end: pos + prefix.length + caret };
}

export function applyEdit(text: string, e: TextEdit): { text: string; start: number; end: number } {
  return { text: text.slice(0, e.from) + e.insert + text.slice(e.to), start: e.start, end: e.end };
}

export const insertAround = (text: string, start: number, end: number, open: string, close: string) =>
  applyEdit(text, aroundEdit(text, start, end, open, close));

export const insertAtLine = (text: string, pos: number, snippet: string) => applyEdit(text, lineEdit(text, pos, snippet));
