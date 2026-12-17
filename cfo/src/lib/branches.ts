// Ramificações de aula: corrige o falso "pulo de linha" em blocos mutuamente
// exclusivos (método via slide × clássico; aprovação × reprovação) ou opcionais
// (caso tenha mais de um aluno). Os blocos continuam visíveis; só as linhas do
// caminho ESCOLHIDO entram na verificação de sequência.
// Os grupos são reconhecidos pelo TÍTULO do bloco s1/s3 na planilha.
import type { Block } from './blocks';
import type { LessonId } from '../config';

export interface BranchOption {
  key: string;
  label: string;
  match: string;
}

export interface BranchSet {
  id: string;
  type: 'exclusive' | 'optional';
  label: string;
  options: BranchOption[];
}

export const normalizeBranchHeader = (str: string | undefined) =>
  (str || '')
    .replace(/<[^>]*>/g, '')
    .replace(/[[\]]/g, '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();

export const BRANCH_METODO: BranchSet = {
  id: 'metodo',
  type: 'exclusive',
  label: 'Como o aluno vai receber a aula?',
  options: [
    { key: 'slide', label: 'Via Slide', match: 'metodo via slide' },
    { key: 'classico', label: 'Clássico', match: 'metodo classico' },
  ],
};

export const BRANCH_ALUNOS: BranchSet = {
  id: 'alunos',
  type: 'optional',
  label: 'Há mais de um aluno?',
  options: [{ key: 'sim', label: 'Mais de um aluno', match: 'caso tenha mais de 01 aluno' }],
};

export const BRANCH_VEREDITO: BranchSet = {
  id: 'veredito',
  type: 'exclusive',
  label: 'Qual o veredito do teste?',
  options: [
    { key: 'aprovado', label: 'Aprovado', match: 'aprovacao' },
    { key: 'reprovado', label: 'Reprovado', match: 'reprovacao' },
  ],
};

export const LESSON_BRANCHES: Partial<Record<LessonId, BranchSet[]>> = {
  admin: [BRANCH_METODO, BRANCH_ALUNOS, BRANCH_VEREDITO],
  mil_sci: [BRANCH_METODO, BRANCH_ALUNOS, BRANCH_VEREDITO],
  mil_career: [BRANCH_METODO, BRANCH_ALUNOS, BRANCH_VEREDITO],
  practice: [BRANCH_VEREDITO],
};

export interface AnchorSet {
  id: string;
  type: BranchSet['type'];
  label: string;
  options: { key: string; label: string; order: number }[];
  anchorGroupId: string;
}

export interface BranchAnalysis {
  /** grupo (s1/s3) -> qual decisão/opção ele representa */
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
      if (n.type === 'group' && (n.tag === 's1' || n.tag === 's3')) {
        const hit = lookup.get(normalizeBranchHeader(n.content));
        if (hit) {
          branchByGroup.set(n.id, { setId: hit.setId, optionKey: hit.optionKey });
          const cfg = config.find((s) => s.id === hit.setId)!;
          if (!setMap.has(hit.setId)) {
            const entry: AnchorSet = { id: cfg.id, type: cfg.type, label: cfg.label, options: [], anchorGroupId: n.id };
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
