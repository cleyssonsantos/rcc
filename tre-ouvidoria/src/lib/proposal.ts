// Regras da proposta: tipos, validação, o BBCode postado e a leitura do tópico.
// O formato segue o MODELO DE POSTAGEM oficial da ouvidoria dos treinadores
// (só ganhou "( ) Correção" no fim da linha "Tipo de envio").

export type ProposalType = 'Projeto' | 'Sugestão' | 'Correção';

/** Ordem dos tipos na linha "Tipo de envio" (a do modelo oficial, com Correção no fim). */
export const TYPE_LINE_ORDER: readonly ProposalType[] = ['Projeto', 'Sugestão', 'Correção'];

export interface Proposal {
  authors: string[];
  order: number | null;
  /** quantos dígitos o número de ordem usa no tópico (01, 02… = 2) */
  orderWidth: number;
  type: ProposalType | null;
  theme: string;
  body: string;
  /** sigilosa: o conteúdo vai por MP ao Ministério dos Treinadores */
  confidential: boolean;
}

export const LIMITS = {
  themeMin: 10,
  themeMax: 180,
  bodyMin: 30,
  coAuthorsMax: 5,
} as const;

/** Texto que vai no tópico no lugar da proposta, quando ela é sigilosa. */
export const CONFIDENTIAL_NOTICE = 'Enviada por MP ao Ministério dos Treinadores, por conter conteúdo sigiloso.';

export const VERDICT_PENDING = 'Aguardando análise.';

export function typeLine(type: ProposalType | null): string {
  return TYPE_LINE_ORDER.map((t) => `(${t === type ? 'X' : ' '}) ${t}`).join(' ');
}

export function formatOrder(order: number | null, width: number): string {
  return order === null ? '' : String(order).padStart(width, '0');
}

/** Junta os autores como manda a regra: "benjlfbaby / Kesie". */
export function authorsLine(authors: string[]): string {
  return authors.map((a) => a.trim()).filter(Boolean).join(' / ');
}

/** Post no modelo oficial. `body` troca o texto da proposta (aviso público de proposta sigilosa). */
export function buildBBCode(p: Proposal, body = p.body): string {
  return [
    `[b]Nickname:[/b] ${authorsLine(p.authors)}`,
    `[b]Ordem:[/b] ${formatOrder(p.order, p.orderWidth)}`,
    `[b]Tipo de envio: [/b]${typeLine(p.type)}`,
    `[b]Tema: [/b]${p.theme.trim()}`,
    `[b]Proposta:[/b] ${body.trim()}`,
    '',
    `[b]Veredito:[/b] ${VERDICT_PENDING}`,
  ].join('\n');
}

export interface Check {
  id: 'type' | 'order' | 'theme' | 'body' | 'delivery';
  label: string;
  ok: boolean;
  hint?: string;
}

export function proposalChecks(p: Proposal, ministryCount: number): Check[] {
  const t = p.theme.trim().length;
  const b = p.body.trim().length;
  const checks: Check[] = [
    { id: 'type', label: 'Tipo de envio escolhido', ok: p.type !== null, hint: 'Escolha Correção, Sugestão ou Projeto.' },
    {
      id: 'order',
      label: 'Ordem definida',
      ok: p.order !== null && Number.isInteger(p.order) && p.order > 0,
      hint: 'Informe a ordem (última + 1).',
    },
    {
      id: 'theme',
      label: 'Tema preenchido',
      ok: t >= LIMITS.themeMin && t <= LIMITS.themeMax,
      hint: t > LIMITS.themeMax ? `O tema passou de ${LIMITS.themeMax} caracteres.` : `Resuma em pelo menos ${LIMITS.themeMin} caracteres.`,
    },
    { id: 'body', label: 'Proposta detalhada', ok: b >= LIMITS.bodyMin, hint: `Descreva com pelo menos ${LIMITS.bodyMin} caracteres.` },
  ];
  if (p.confidential) {
    checks.push({
      id: 'delivery',
      label: 'Destinatários da MP',
      ok: ministryCount > 0,
      hint: 'A lista do Ministério dos Treinadores não carregou.',
    });
  }
  return checks;
}

// ---------- leitura do tópico ----------

const NAMED_ENTITIES: Record<string, string> = {
  nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', apos: "'",
  atilde: 'ã', Atilde: 'Ã', ccedil: 'ç', Ccedil: 'Ç', aacute: 'á', eacute: 'é', iacute: 'í', oacute: 'ó', uacute: 'ú',
  ecirc: 'ê', ocirc: 'ô', acirc: 'â', otilde: 'õ', agrave: 'à', ordm: 'º', deg: '°',
};

export function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, code: string) => {
    if (code[0] === '#') {
      const n = code[1] === 'x' || code[1] === 'X' ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : m;
    }
    return NAMED_ENTITIES[code] ?? m;
  });
}

/** HTML de uma página do tópico → texto, com as quebras de linha dos posts. */
export function htmlToText(html: string): string {
  return decodeEntities(
    html
      .replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/(p|div|li|tr|blockquote|h\d|dd|dt|td)>/gi, '\n')
      .replace(/<[^>]*>/g, ''),
  ).replace(/[ \t\u00a0]+/g, ' ');
}

const ORDER_RE = /\bOrdem\s*:\s*(\d{1,6})\b/gi;

/** Maior "Ordem: N" da página e quantos dígitos ele usa, ou null. */
export function parseLatestOrder(html: string): { latest: number; width: number } | null {
  let best: { latest: number; width: number } | null = null;
  for (const m of htmlToText(html).matchAll(ORDER_RE)) {
    const n = Number(m[1]);
    if (!best || n > best.latest) best = { latest: n, width: m[1].length };
  }
  return best;
}

export type VerdictStatus = 'pending' | 'approved' | 'rejected' | 'other';

export function verdictStatus(verdict: string): VerdictStatus {
  const v = verdict.toLowerCase();
  if (/reprovad|negad|indeferid|recusad|arquivad/.test(v)) return 'rejected';
  if (/aprovad|deferid|aceit/.test(v)) return 'approved';
  if (!v.trim() || /aguardando|an[áa]lise|pendente/.test(v)) return 'pending';
  return 'other';
}

export interface ProposalSummary {
  order: number;
  orderText: string;
  authors: string;
  type: ProposalType | null;
  theme: string;
  verdict: string;
  status: VerdictStatus;
}

const TYPE_NAMES: Record<string, ProposalType> = { projeto: 'Projeto', 'sugestão': 'Sugestão', sugestao: 'Sugestão', 'correção': 'Correção', correcao: 'Correção' };

/**
 * Propostas de uma página do tópico. Lê o texto (não depende do tema do fórum):
 * cada proposta começa em "Nickname:". O modelo do primeiro post não tem número na
 * ordem, então fica de fora. Se a mesma ordem aparece de novo (citação na resposta
 * da liderança), vale a versão que já tem veredito. Dentro de um trecho vale o último
 * "Veredito:", porque a resposta da liderança vem depois do post citado.
 */
export function parseProposals(html: string): ProposalSummary[] {
  const text = htmlToText(html);
  const chunks = text.split(/\bNickname\s*:/i).slice(1);
  const byOrder = new Map<number, ProposalSummary>();
  for (const chunk of chunks) {
    const order = chunk.match(/\bOrdem\s*:\s*(\d{1,6})\b/i);
    if (!order) continue;
    const field = (re: RegExp) => chunk.match(re)?.[1]?.trim() ?? '';
    const typeMatch = chunk.match(/\(\s*[xX]\s*\)\s*(Projeto|Sugest[ãa]o|Corre[çc][ãa]o)/i);
    // o último "Veredito:" do trecho: numa citação, o da liderança vem depois do original
    const verdicts = [...chunk.matchAll(/\bVeredito\s*:\s*([^\n]*)/gi)].map((m) => m[1].trim()).filter(Boolean);
    const verdict = verdicts[verdicts.length - 1] ?? '';
    const item: ProposalSummary = {
      order: Number(order[1]),
      orderText: order[1],
      authors: chunk.split('\n')[0].trim(),
      type: typeMatch ? (TYPE_NAMES[typeMatch[1].toLowerCase()] ?? null) : null,
      theme: field(/\bTema\s*:\s*([^\n]*)/i),
      verdict,
      status: verdictStatus(verdict),
    };
    const prev = byOrder.get(item.order);
    // fica a versão com veredito; entre duas do mesmo tipo, a mais recente (vem depois na página)
    if (!prev) byOrder.set(item.order, item);
    else if (item.status !== 'pending' || prev.status === 'pending') {
      // a citação pode não ter todas as linhas: completa com as do post original
      byOrder.set(item.order, { ...item, type: item.type ?? prev.type, theme: item.theme || prev.theme, authors: item.authors || prev.authors });
    }
  }
  return [...byOrder.values()].sort((a, b) => b.order - a.order);
}

/** Offsets das páginas anteriores linkadas na paginação, do mais novo para o mais antigo. */
export function previousPageOffsets(html: string, topicId: number, currentOffset: number | null): number[] {
  const offsets = new Set<number>();
  for (const m of html.matchAll(new RegExp(`/t${topicId}(?:p(\\d+))?-`, 'g'))) offsets.add(m[1] ? Number(m[1]) : 0);
  const current = currentOffset ?? Math.max(-1, ...offsets);
  return [...offsets].filter((o) => o < current).sort((a, b) => b - a);
}

/** Offset da página a partir da URL final (depois do redirecionamento do ?view=newest). */
export function offsetFromUrl(url: string, topicId: number): number | null {
  const m = url.match(new RegExp(`/t${topicId}(?:p(\\d+))?-`));
  if (!m) return null;
  return m[1] ? Number(m[1]) : 0;
}

// ---------- modelos de texto para a proposta ----------

export const TEMPLATES: Record<ProposalType, string> = {
  'Correção': [
    '',
    '[b]Onde está o erro:[/b] (script, documento ou tópico; coloque o link, se tiver)',
    '',
    '[b]Como está hoje:[/b]',
    '[quote]Cole aqui o trecho com o erro.[/quote]',
    '',
    '[b]Como deve ficar:[/b]',
    '[quote]Cole aqui o trecho corrigido.[/quote]',
  ].join('\n'),
  'Sugestão': [
    '',
    '[b]O que será alterado:[/b] (qual script, documento ou processo da companhia)',
    '',
    '[b]Como é hoje:[/b]',
    '',
    '',
    '[b]Como ficaria com a sugestão:[/b]',
    '',
    '',
    '[b]Por que a mudança é relevante:[/b]',
    '',
  ].join('\n'),
  'Projeto': [
    '',
    '[b]Objetivo:[/b]',
    '',
    '',
    '[b]O que há de novo:[/b] (por que é uma ideia original, sem base em material existente)',
    '',
    '',
    '[b]Como vai funcionar:[/b]',
    '',
    '',
    '[b]O que é preciso para implantar:[/b]',
    '',
    '',
    '[b]Anexos:[/b] (links de imagens, documentos ou demonstrações)',
    '',
  ].join('\n'),
};
