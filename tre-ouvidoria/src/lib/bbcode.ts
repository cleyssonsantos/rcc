// Parser de BBCode do Forumeiros para a pré-visualização da proposta.
// Gera uma árvore que o BBCodeView transforma em elementos React: nada de innerHTML,
// então texto digitado nunca vira HTML/script. Tag desconhecida, sem fechamento ou
// fechada fora de ordem continua aparecendo como texto, como no fórum.

export type BBNode =
  | { type: 'text'; text: string }
  | { type: 'tag'; name: string; attr?: string; children: BBNode[] };

/** Tags com conteúdo. */
const PAIRED = new Set([
  'b', 'i', 'u', 's', 'strike', 'sub', 'sup',
  'left', 'center', 'right', 'justify',
  'quote', 'code', 'spoiler', 'hide',
  'url', 'img', 'size', 'color', 'font',
  'list', 'table', 'tr', 'td',
]);
/** Tags sem fechamento. */
const VOID = new Set(['*', 'hr']);

/** Conteúdo cru (BBCode dentro delas não é interpretado). */
const RAW = new Set(['code']);

const TOKEN = /\[(\/?)([a-z]+|\*)(?:=("[^"\]]*"|[^\]]*))?\]/gi;

interface Frame {
  name: string;
  attr?: string;
  source: string;
  children: BBNode[];
}

function pushText(list: BBNode[], text: string) {
  if (!text) return;
  const last = list[list.length - 1];
  if (last && last.type === 'text') last.text += text;
  else list.push({ type: 'text', text });
}

function unquote(attr: string | undefined): string | undefined {
  if (attr === undefined) return undefined;
  const t = attr.trim();
  return t.length >= 2 && t.startsWith('"') && t.endsWith('"') ? t.slice(1, -1) : t;
}

export function parseBBCode(input: string): BBNode[] {
  const root: Frame = { name: '#root', source: '', children: [] };
  const stack: Frame[] = [root];
  const top = () => stack[stack.length - 1];
  let last = 0;

  /** Desfaz um frame sem fechamento: a tag de abertura volta a ser texto. */
  const unwind = (frame: Frame, into: BBNode[]) => {
    pushText(into, frame.source);
    for (const child of frame.children) {
      if (child.type === 'text') pushText(into, child.text);
      else into.push(child);
    }
  };

  TOKEN.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = TOKEN.exec(input))) {
    const [source, slash, rawName, rawAttr] = m;
    const name = rawName.toLowerCase();
    pushText(top().children, input.slice(last, m.index));
    last = m.index + source.length;

    if (!slash && VOID.has(name)) {
      top().children.push({ type: 'tag', name, children: [] });
      continue;
    }
    if (!PAIRED.has(name)) {
      pushText(top().children, source);
      continue;
    }
    if (!slash) {
      if (RAW.has(name)) {
        const close = input.toLowerCase().indexOf(`[/${name}]`, last);
        if (close === -1) {
          pushText(top().children, source);
          continue;
        }
        top().children.push({ type: 'tag', name, attr: unquote(rawAttr), children: [{ type: 'text', text: input.slice(last, close) }] });
        last = close + name.length + 3;
        TOKEN.lastIndex = last;
        continue;
      }
      stack.push({ name, attr: unquote(rawAttr), source, children: [] });
      continue;
    }
    // fechamento: procura a abertura correspondente
    let idx = -1;
    for (let i = stack.length - 1; i > 0; i--) {
      if (stack[i].name === name) {
        idx = i;
        break;
      }
    }
    if (idx === -1) {
      pushText(top().children, source);
      continue;
    }
    // tags abertas depois dela e nunca fechadas viram texto dentro dela
    while (stack.length - 1 > idx) {
      const orphan = stack.pop()!;
      unwind(orphan, top().children);
    }
    const frame = stack.pop()!;
    top().children.push({ type: 'tag', name: frame.name, attr: frame.attr, children: frame.children });
  }
  pushText(top().children, input.slice(last));
  while (stack.length > 1) {
    const orphan = stack.pop()!;
    unwind(orphan, top().children);
  }
  return root.children;
}

/** Texto puro de uma lista de nós (para [url]…[/url] e [img]…[/img]). */
export function plainText(nodes: BBNode[]): string {
  return nodes.map((n) => (n.type === 'text' ? n.text : plainText(n.children))).join('');
}

// ---------- sanitização dos atributos ----------

/** Só http(s), âncora ou caminho relativo do próprio fórum. */
export function safeHref(raw: string | undefined): string | null {
  if (!raw) return null;
  const url = raw.trim();
  if (/^https?:\/\//i.test(url)) return url;
  if (/^(\/(?!\/)|#)/.test(url)) return url;
  if (/^www\./i.test(url)) return `https://${url}`;
  return null;
}

export function safeImage(raw: string | undefined): string | null {
  if (!raw) return null;
  const url = raw.trim();
  return /^https?:\/\/[^\s"'<>]+$/i.test(url) ? url : null;
}

const COLOR_NAMES = /^[a-z]{3,20}$/i;
export function safeColor(raw: string | undefined): string | null {
  if (!raw) return null;
  const c = raw.trim();
  if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(c)) return c;
  if (COLOR_NAMES.test(c)) return c.toLowerCase();
  return null;
}

/** [size=N] do Forumeiros é em pixels; limitado para a prévia não quebrar. */
export function safeSize(raw: string | undefined): number | null {
  const n = Number(String(raw ?? '').trim());
  if (!Number.isFinite(n) || n <= 0) return null;
  return Math.min(48, Math.max(7, Math.round(n)));
}

export function safeFont(raw: string | undefined): string | null {
  if (!raw) return null;
  const f = raw.trim();
  return /^[\p{L}\d \-]{1,40}$/u.test(f) ? f : null;
}
