// Conversão de BBCode simples (o mesmo subconjunto do painel antigo) e um
// tokenizador do "HTML" resultante, usado pelo <RichText>.

export function convertBBCodeToHtml(text: string): string {
  if (!text) return '';
  return text
    .replace(/\[b\]/gi, '<b>')
    .replace(/\[\/b\]/gi, '</b>')
    .replace(/\[i\]/gi, '<i>')
    .replace(/\[\/i\]/gi, '</i>')
    .replace(/\[u\]/gi, '<u>')
    .replace(/\[\/u\]/gi, '</u>')
    .replace(/\[color=([^\]]+)\]/gi, '<color=$1>')
    .replace(/\[\/color\]/gi, '</color>')
    .replace(/\[url=([^\]]+)\]/gi, '<a href="$1">')
    .replace(/\[\/url\]/gi, '</a>')
    .replace(/\[br\]/gi, '<br>');
}

/** Texto que vai para a área de transferência quando o professor clica numa linha. */
export function stripTags(str: string): string {
  if (!str) return '';
  return str.replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, '');
}

export interface RichStyle {
  fontWeight: 'normal' | 'bold';
  fontStyle: 'normal' | 'italic';
  textDecoration: 'none' | 'underline';
  color: string;
}

export type RichToken =
  | { kind: 'br' }
  | { kind: 'text'; text: string; style: RichStyle; href?: string; target?: string };

/** Só deixa passar links http(s), mailto, âncoras (#) e caminhos relativos. */
export function safeHref(href: string): string | null {
  const s = href.trim();
  if (/^[a-z][a-z0-9+.-]*:/i.test(s) && !/^(https?|mailto):/i.test(s)) return null;
  return s;
}

const SPLIT = /(<\/?(?:b|i|u|a(?: [^>]+)?|color(?:=[^>]+)?|br)\s*\/?>)/gi;

export function tokenizeRich(text: string): RichToken[] {
  if (!text) return [];
  const tokens: RichToken[] = [];
  const style: RichStyle = { fontWeight: 'normal', fontStyle: 'normal', textDecoration: 'none', color: 'inherit' };
  const colorStack: string[] = [];
  let link: string | null = null;
  let target = '_blank';

  for (const part of text.split(SPLIT)) {
    if (!part) continue;
    const lower = part.toLowerCase();
    if (/^<b\s*\/?>$/.test(lower)) { style.fontWeight = 'bold'; continue; }
    if (lower === '</b>') { style.fontWeight = 'normal'; continue; }
    if (/^<i\s*\/?>$/.test(lower)) { style.fontStyle = 'italic'; continue; }
    if (lower === '</i>') { style.fontStyle = 'normal'; continue; }
    if (/^<u\s*\/?>$/.test(lower)) { style.textDecoration = 'underline'; continue; }
    if (lower === '</u>') { style.textDecoration = 'none'; continue; }
    const color = part.match(/^<color=([^>]+)>$/i);
    if (color) { colorStack.push(style.color); style.color = color[1]; continue; }
    if (lower === '</color>') { style.color = colorStack.pop() || 'inherit'; continue; }
    if (lower.startsWith('<a ')) {
      const hrefMatch = part.match(/href=["']?([^"'\s>]+)["']?/i);
      const targetMatch = part.match(/target=["']?([^"'\s>]+)["']?/i);
      if (hrefMatch) {
        link = hrefMatch[1];
        target = targetMatch ? targetMatch[1] : link.startsWith('#') ? '_self' : '_blank';
      }
      continue;
    }
    if (lower === '</a>') { link = null; target = '_blank'; continue; }
    if (/^<br\s*\/?>$/.test(lower)) { tokens.push({ kind: 'br' }); continue; }

    const token: RichToken = { kind: 'text', text: part, style: { ...style } };
    const href = link ? safeHref(link) : null;
    if (href) { token.href = href; token.target = target; }
    tokens.push(token);
  }
  return tokens;
}
