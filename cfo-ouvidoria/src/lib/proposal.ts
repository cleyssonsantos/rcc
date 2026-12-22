// Regras da proposta: tipos, validação e o BBCode postado no tópico.
// O formato do BBCode é o MESMO da ouvidoria antiga (só ganhou o tipo "Correção"),
// para a liderança continuar lendo igual e a detecção do número de ordem continuar funcionando.

export type ProposalType = 'Projeto' | 'Sugestão' | 'Correção';

/** Ordem em que os tipos aparecem na linha "(X) Projeto ( ) Sugestão ( ) Correção" do post. */
export const TYPE_LINE_ORDER: readonly ProposalType[] = ['Projeto', 'Sugestão', 'Correção'];

export interface Proposal {
  authors: string[];
  order: number | null;
  type: ProposalType | null;
  synthesis: string;
  explanation: string;
  sentToLeadership: boolean;
}

export const LIMITS = {
  synthesisMin: 10,
  synthesisMax: 180,
  explanationMin: 30,
  coAuthorsMax: 5,
} as const;

export function typeLine(type: ProposalType | null): string {
  return TYPE_LINE_ORDER.map((t) => `(${t === type ? 'X' : ' '}) ${t}`).join('  ');
}

export function statusText(sentToLeadership: boolean): string {
  return sentToLeadership ? 'Enviado à liderança.' : 'Aguardando análise.';
}

/** Junta os autores no formato do fórum: "Nick1 / Nick2". */
export function authorsLine(authors: string[]): string {
  return authors.map((a) => a.trim()).filter(Boolean).join(' / ');
}

export function buildBBCode(p: Proposal): string {
  return [
    `[b]Nick:[/b] ${authorsLine(p.authors)}`,
    `[b]Número de ordem:[/b] ${p.order ?? ''}`,
    typeLine(p.type),
    `[b]Síntese:[/b] ${p.synthesis.trim()}`,
    '',
    '[b]Explicação:[/b]',
    p.explanation.trim(),
    '',
    `[b]Status:[/b] ${statusText(p.sentToLeadership)}`,
  ].join('\n');
}

export interface Check {
  id: 'type' | 'order' | 'synthesis' | 'explanation';
  label: string;
  ok: boolean;
  hint?: string;
}

export function proposalChecks(p: Proposal): Check[] {
  const s = p.synthesis.trim().length;
  const e = p.explanation.trim().length;
  return [
    { id: 'type', label: 'Tipo da proposta escolhido', ok: p.type !== null, hint: 'Escolha Correção, Sugestão ou Projeto.' },
    {
      id: 'order',
      label: 'Número de ordem definido',
      ok: p.order !== null && Number.isInteger(p.order) && p.order > 0,
      hint: 'Informe o número de ordem (último + 1).',
    },
    {
      id: 'synthesis',
      label: 'Síntese preenchida',
      ok: s >= LIMITS.synthesisMin && s <= LIMITS.synthesisMax,
      hint: s > LIMITS.synthesisMax ? `A síntese passou de ${LIMITS.synthesisMax} caracteres.` : `Resuma em pelo menos ${LIMITS.synthesisMin} caracteres.`,
    },
    {
      id: 'explanation',
      label: 'Explicação detalhada',
      ok: e >= LIMITS.explanationMin,
      hint: `Explique com pelo menos ${LIMITS.explanationMin} caracteres.`,
    },
  ];
}

export const isReady = (p: Proposal) => proposalChecks(p).every((c) => c.ok);

// ---------- número de ordem ----------

const NAMED_ENTITIES: Record<string, string> = {
  nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', apos: "'",
  uacute: 'ú', Uacute: 'Ú', ordm: 'º', deg: '°',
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

/** Maior "Número de ordem: N" encontrado no HTML de uma página do tópico, ou null. */
export function parseLatestOrder(html: string): number | null {
  const text = decodeEntities(html.replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]*>/g, ' '));
  let max: number | null = null;
  for (const m of text.matchAll(/N[úu]mero\s+de\s+ordem\s*:?\s*(?:n[ºo°.]\s*)?(\d{1,6})\b/gi)) {
    const n = Number(m[1]);
    if (max === null || n > max) max = n;
  }
  return max;
}

/**
 * Offsets das páginas do tópico linkadas na paginação (/t24419p30-cfo-ouvidoria → 30),
 * em ordem decrescente e sem a página atual. Usado para voltar páginas quando a última
 * página só tem respostas sem número de ordem.
 */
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

// ---------- modelos de texto para a explicação ----------

export const TEMPLATES: Record<ProposalType, string> = {
  'Correção': [
    '[b]Onde está o erro:[/b] (script, manual, tópico ou página; coloque o link, se tiver)',
    '',
    '[b]Como está hoje:[/b]',
    '[quote]Cole aqui o trecho com o erro.[/quote]',
    '',
    '[b]Como deve ficar:[/b]',
    '[quote]Cole aqui o trecho corrigido.[/quote]',
  ].join('\n'),
  'Sugestão': [
    '[b]O que será alterado:[/b] (qual material, script ou processo)',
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
    '[b]Resultados esperados para o CFO:[/b]',
    '',
  ].join('\n'),
};
