// Só na versão de demonstração (build --mode demo): os roteiros do CFO são
// sigilosos, então o texto de cada linha é trocado por letras aleatórias antes
// de chegar na tela (a tela ainda desfoca por cima). O tamanho das palavras, a
// pontuação e a formatação (negrito, cor, quebras) ficam iguais, para a aula
// continuar parecendo uma aula e todas as funções seguirem iguais.
// É aleatório de verdade (não é uma cifra), então não dá para "desembaralhar".
import type { Block } from './blocks';
import { BRANCH_ALUNOS, BRANCH_METODO, BRANCH_VEREDITO, normalizeBranchHeader } from './branches';

type Rng = () => number;

const UPPER = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const LOWER = 'abcdefghijklmnopqrstuvwxyz';
const DIGITS = '0123456789';

/** Tags de BBCode cujo parâmetro é só estilo (pode ficar). */
const STYLE_PARAMS = new Set(['color', 'size', 'font', 'align', 'bgcolor', 'highlight']);

// [tag] [/tag] [tag=param] · <tag ...> </tag> · {USERNAME}
const TOKEN = /(\[\/?[a-z*]+(?:=[^\]]*)?\]|<\/?[a-z][^>]*>|\{[A-Z_]+\})/gi;

const pick = (chars: string, rng: Rng) => chars[Math.floor(rng() * chars.length)];

function scramble(text: string, rng: Rng): string {
  let out = '';
  for (const ch of text) {
    if (/\d/.test(ch)) out += pick(DIGITS, rng);
    else if (/\p{L}/u.test(ch)) out += ch !== ch.toLowerCase() ? pick(UPPER, rng) : pick(LOWER, rng);
    else out += ch;
  }
  return out;
}

function maskToken(token: string, rng: Rng): string {
  if (token.startsWith('{')) return token;
  if (token.startsWith('[')) {
    const m = token.match(/^\[([a-z*]+)=([^\]]*)\]$/i);
    if (!m) return token;
    const name = m[1].toLowerCase();
    if (name === 'url') return '[url=#]';
    return STYLE_PARAMS.has(name) ? token : `[${m[1]}=${scramble(m[2], rng)}]`;
  }
  // HTML: mantém só o nome da tag (atributos podem ter links ou texto).
  if (/^<color=/i.test(token)) return token;
  const m = token.match(/^<(\/?)([a-z][a-z0-9]*)/i)!;
  if (!m[1] && m[2].toLowerCase() === 'a') return '<a href="#">';
  return `<${m[1]}${m[2]}>`;
}

export function maskText(text: string, rng: Rng = Math.random): string {
  if (!text) return text;
  return text
    .split(TOKEN)
    .map((part, i) => (i % 2 === 1 ? maskToken(part, rng) : scramble(part, rng)))
    .join('');
}

/** Títulos de ramificação (s1/s3) precisam ficar legíveis: a verificação de pulo de linha depende deles. */
const BRANCH_HEADERS = new Set([BRANCH_METODO, BRANCH_ALUNOS, BRANCH_VEREDITO].flatMap((s) => s.options.map((o) => o.match)));

const keepsText = (b: Block) => b.id === 'init-title' || (b.type === 'group' && BRANCH_HEADERS.has(normalizeBranchHeader(b.content)));

export function maskBlocks(blocks: Block[], rng: Rng = Math.random): Block[] {
  return blocks.map((b) => ({
    ...b,
    content: keepsText(b) ? b.content : maskText(b.content, rng),
    extra: maskText(b.extra, rng),
    children: b.children && maskBlocks(b.children, rng),
  }));
}
