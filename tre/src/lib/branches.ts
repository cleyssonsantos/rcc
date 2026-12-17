// Ramificações do roteiro: blocos que só valem para um caminho da aula
// (método via slide × clássico, conhece × não conhece os comandos, aprovação ×
// reprovação) ou que são opcionais (mais de um soldado). Os blocos continuam
// visíveis; só as falas dos caminhos ESCOLHIDOS entram na verificação de pulo de linha.
// Os grupos são reconhecidos pelo TÍTULO do bloco recolhível no roteiro.
import type { Block } from './blocks';
import type { CourseId } from '../config';

export interface BranchOption {
  key: string;
  label: string;
  match: string;
}

export interface BranchSet {
  id: string;
  /** exclusive: um caminho só · optional: sim/não · multiple: pode marcar vários */
  type: 'exclusive' | 'optional' | 'multiple';
  label: string;
  hint?: string;
  options: BranchOption[];
}

export const normalizeBranchHeader = (str: string | undefined) =>
  (str || '')
    .replace(/<[^>]*>/g, '')
    .replace(/[[\]:]/g, '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();

export const BRANCH_METODO: BranchSet = {
  id: 'metodo',
  type: 'exclusive',
  label: 'Como o sargento vai receber a aula?',
  options: [
    { key: 'slide', label: 'Via Slide', match: 'metodo via slide' },
    { key: 'classico', label: 'Clássico', match: 'metodo classico' },
  ],
};

export const BRANCH_SOLDADOS: BranchSet = {
  id: 'soldados',
  type: 'optional',
  label: 'Há mais de um soldado?',
  options: [{ key: 'sim', label: 'Mais de um soldado', match: 'caso haja mais de um soldado' }],
};

export const BRANCH_COMANDOS: BranchSet = {
  id: 'comandos',
  type: 'exclusive',
  label: 'Os soldados conhecem os comandos apresente-se e dispensado?',
  options: [
    { key: 'nao', label: 'Não conhecem', match: 'caso algum soldado nao conheca os comandos' },
    { key: 'sim', label: 'Conhecem', match: 'caso o soldado conheca os comandos' },
  ],
};

export const BRANCH_RESULTADO: BranchSet = {
  id: 'resultado',
  type: 'multiple',
  label: 'Qual foi o resultado da turma?',
  hint: 'Com resultados diferentes na turma, marque os dois.',
  options: [
    { key: 'aprovado', label: 'Aprovados', match: 'aprovacao' },
    { key: 'reprovado', label: 'Reprovados', match: 'reprovacao' },
  ],
};

export const COURSE_BRANCHES: Record<CourseId, BranchSet[]> = {
  CAS: [BRANCH_SOLDADOS, BRANCH_COMANDOS, BRANCH_RESULTADO],
  CFS: [BRANCH_METODO, BRANCH_RESULTADO],
};

export interface AnchorSet {
  id: string;
  type: BranchSet['type'];
  label: string;
  hint?: string;
  options: { key: string; label: string; order: number }[];
  anchorGroupId: string;
}

export interface BranchAnalysis {
  /** grupo -> qual decisão/opção ele representa */
  branchByGroup: Map<string, { setId: string; optionKey: string }>;
  /** grupo onde os botões da decisão são desenhados (o primeiro encontrado) */
  anchorMap: Map<string, AnchorSet>;
}

export function analyzeBranches(blocks: Block[], config: BranchSet[] | null | undefined): BranchAnalysis {
  const branchByGroup: BranchAnalysis['branchByGroup'] = new Map();
  const anchorMap: BranchAnalysis['anchorMap'] = new Map();
  if (!config) return { branchByGroup, anchorMap };

  const lookup = new Map<string, { setId: string; optionKey: string; order: number }>();
  config.forEach((s) => s.options.forEach((o, order) => lookup.set(o.match, { setId: s.id, optionKey: o.key, order })));
  const setMap = new Map<string, AnchorSet>();

  const walk = (nodes: Block[] | undefined) => {
    if (!nodes) return;
    for (const n of nodes) {
      if (n.tag === 'group') {
        const hit = lookup.get(normalizeBranchHeader(n.text));
        if (hit) {
          branchByGroup.set(n.id, { setId: hit.setId, optionKey: hit.optionKey });
          const cfg = config.find((s) => s.id === hit.setId)!;
          if (!setMap.has(hit.setId)) {
            const entry: AnchorSet = { id: cfg.id, type: cfg.type, label: cfg.label, hint: cfg.hint, options: [], anchorGroupId: n.id };
            setMap.set(hit.setId, entry);
            anchorMap.set(n.id, entry);
          }
          const opt = cfg.options.find((o) => o.key === hit.optionKey)!;
          setMap.get(hit.setId)!.options.push({ key: hit.optionKey, label: opt.label, order: hit.order });
        }
      }
      if (n.children) walk(n.children);
    }
  };
  walk(blocks);
  anchorMap.forEach((set) => set.options.sort((a, b) => a.order - b.order));
  return { branchByGroup, anchorMap };
}

/** Nova seleção de um conjunto depois de clicar em `value`. */
export function toggleBranch(type: BranchSet['type'], current: readonly string[] | undefined, value: string): string[] {
  const cur = current ?? [];
  if (type === 'multiple') return cur.includes(value) ? cur.filter((v) => v !== value) : [...cur, value];
  return cur.length === 1 && cur[0] === value ? [] : [value];
}
