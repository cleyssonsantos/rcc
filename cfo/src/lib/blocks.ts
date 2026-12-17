// Estrutura do roteiro: cada linha da planilha (tag / conteúdo / extra) vira um
// bloco. s1…s2 e s3…s4 abrem/fecham grupos (spoilers). A semântica é a mesma
// do painel antigo, mas os ids agora são determinísticos (posição da linha).

export interface ContentRow {
  tag: string;
  content: string;
  extra: string;
}

export interface Block {
  id: string;
  parentId?: string;
  type: 'group' | 'leaf';
  tag: string;
  content: string;
  extra: string;
  children?: Block[];
  level?: 1 | 2;
}

export type RenderNode =
  | Block
  | { id: string; tag: 'mex-group'; items: Block[] }
  | { id: string; tag: 'qa-group'; question: Block; answer: Block };

/** Tags que entram na sequência (verificação de pulo de linha). */
export const CLICKABLE_TAGS = ['line', 'title', 'p'];

export function rowsToContentRows(rows: string[][]): ContentRow[] {
  return rows
    .map((row) => ({
      tag: row[0]?.toLowerCase().trim() || '',
      content: row[1] || '',
      extra: row[2] || '',
    }))
    .filter((r) => r.tag !== '');
}

export function parseRowsToBlocks(rows: ContentRow[], idPrefix = 'r'): Block[] {
  let i = 0;
  const parseLevel = (untilTags: string[] = [], parentId?: string): Block[] => {
    const current: Block[] = [];
    while (i < rows.length) {
      const row = rows[i];
      const tag = row.tag.toLowerCase();
      if (untilTags.includes(tag)) return current;
      const id = `${idPrefix}${i}`;
      if (tag === 's1' || tag === 's3') {
        i++;
        const children = parseLevel([tag === 's1' ? 's2' : 's4'], id);
        current.push({
          id,
          parentId,
          type: 'group',
          tag,
          content: row.content,
          extra: row.extra,
          children,
          level: tag === 's1' ? 1 : 2,
        });
        i++;
      } else if (tag === 's2' || tag === 's4') {
        return current;
      } else {
        current.push({ id, parentId, type: 'leaf', tag, content: row.content, extra: row.extra });
        i++;
      }
    }
    return current;
  };
  return parseLevel();
}

/** Bloco "Procedimentos Iniciais" injetado no topo de toda aula. */
export function initProceduresToBlocks(rows: string[][]): Block[] {
  const items: Block[] = rows
    .filter((r) => r[0])
    .map((r, idx) => ({ id: `init${idx}`, type: 'leaf', tag: 'att1', content: r[0], extra: '' }));
  if (items.length === 0) return [];
  return [{ id: 'init-title', type: 'leaf', tag: 'mst', content: 'Procedimentos Iniciais', extra: '' }, ...items];
}

/** Agrupa "mex" seguidos (lista de exemplos) e "p" + "rep" (pergunta + resposta). */
export function groupNodes(nodes: Block[] | undefined): RenderNode[] {
  if (!nodes) return [];
  const result: RenderNode[] = [];
  let mexGroup: { id: string; tag: 'mex-group'; items: Block[] } | null = null;
  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i];
    if (node.tag === 'mex') {
      if (!mexGroup) {
        mexGroup = { id: `mex-group-${node.id}`, tag: 'mex-group', items: [node] };
        result.push(mexGroup);
      } else {
        mexGroup.items.push(node);
      }
      continue;
    }
    mexGroup = null;
    if (node.tag === 'p') {
      const next = nodes[i + 1];
      if (next && next.tag === 'rep') {
        result.push({ id: `qa-group-${node.id}`, tag: 'qa-group', question: node, answer: next });
        i++;
        continue;
      }
    }
    result.push(node.children ? { ...node, children: groupNodes(node.children) as Block[] } : node);
  }
  return result;
}

/** Folhas clicáveis (na ordem) que estão num caminho ativo. */
export function computeSequence(blocks: Block[], isGroupActive: (groupId: string) => boolean, isBranchGroup: (groupId: string) => boolean): string[] {
  const seq: string[] = [];
  const traverse = (nodes: Block[], active: boolean) => {
    for (const node of nodes) {
      let childActive = active;
      if (isBranchGroup(node.id)) childActive = active && isGroupActive(node.id);
      if (active && node.type === 'leaf' && CLICKABLE_TAGS.includes(node.tag || '')) seq.push(node.id);
      if (node.children) traverse(node.children, childActive);
    }
  };
  traverse(blocks, true);
  return seq;
}

/** Linhas que ficaram para trás antes da última linha clicada. */
export function computeSkipped(sequence: string[], clicked: ReadonlySet<string>): Set<string> {
  const skipped = new Set<string>();
  if (clicked.size === 0) return skipped;
  let maxIndex = -1;
  sequence.forEach((id, idx) => {
    if (clicked.has(id)) maxIndex = idx;
  });
  for (let i = 0; i < maxIndex; i++) {
    if (!clicked.has(sequence[i])) skipped.add(sequence[i]);
  }
  return skipped;
}

/** Clicar nesta linha agora é um pulo? (existe linha anterior ainda não clicada) */
export function isSkipAttempt(sequence: string[], clicked: ReadonlySet<string>, id: string): boolean {
  const index = sequence.indexOf(id);
  if (index === -1) return false;
  const firstUnclicked = sequence.findIndex((sid) => !clicked.has(sid));
  return firstUnclicked !== -1 && index > firstUnclicked;
}
