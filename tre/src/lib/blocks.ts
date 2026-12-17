// Estrutura do roteiro já convertida (ver content/script.ts): cada fala, título,
// orientação ou bloco recolhível vira um Block com id determinístico.

export type BlockTag =
  | 'title' // título de seção (clicável)
  | 'line' // fala do treinador (clicável)
  | 'note' // orientação ao treinador (não vai para o aluno)
  | 'answer' // resposta esperada de uma pergunta do teste
  | 'br' // espaço
  | 'links' // botões de postagem (fórum, System…)
  | 'group'; // bloco recolhível (spoiler)

export interface ScriptLink {
  label: string;
  url: string;
  icon: 'post' | 'system' | 'check' | 'link';
}

export interface Block {
  id: string;
  tag: BlockTag;
  /** texto puro (falas, títulos, orientações, respostas e título do grupo) */
  text: string;
  children?: Block[];
  links?: ScriptLink[];
}

/** Tags que entram na sequência (verificação de pulo de linha). */
export const CLICKABLE_TAGS: readonly BlockTag[] = ['line', 'title'];

/** Falas clicáveis (na ordem) que estão num caminho ativo. */
export function computeSequence(blocks: Block[], isGroupActive: (groupId: string) => boolean, isBranchGroup: (groupId: string) => boolean): string[] {
  const seq: string[] = [];
  const traverse = (nodes: Block[], active: boolean) => {
    for (const node of nodes) {
      let childActive = active;
      if (isBranchGroup(node.id)) childActive = active && isGroupActive(node.id);
      if (active && CLICKABLE_TAGS.includes(node.tag)) seq.push(node.id);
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

/** Títulos do roteiro (para o sumário lateral). */
export function collectTitles(blocks: Block[]): { id: string; text: string }[] {
  const out: { id: string; text: string }[] = [];
  const walk = (nodes: Block[] | undefined) =>
    nodes?.forEach((n) => {
      if (n.tag === 'title' && n.text.trim()) out.push({ id: n.id, text: n.text.trim() });
      walk(n.children);
    });
  walk(blocks);
  return out;
}
