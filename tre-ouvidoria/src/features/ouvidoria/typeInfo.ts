import { Lightbulb, Rocket, SpellCheck2, type LucideIcon } from 'lucide-react';
import type { ProposalType } from '../../lib/proposal';

export interface TypeInfo {
  type: ProposalType;
  icon: LucideIcon;
  short: string;
  examples: string;
  /** critério completo (mesma regra da ouvidoria dos treinadores) */
  criteria: string;
  placeholder: string;
  /** o que a aprovação rende (regra do tópico) */
  reward: string;
  medals: boolean;
  /** classes do destaque de cada tipo */
  tone: { icon: string; stripe: string; soft: string };
}

/** Ordem de exibição: do ajuste mais simples ao mais elaborado. */
export const TYPES: TypeInfo[] = [
  {
    type: 'Correção',
    icon: SpellCheck2,
    short: 'Ajustes simples e pontuais no texto.',
    examples: 'Ortografia, palavra trocada, pontuação, erro de digitação.',
    criteria:
      'Correções correspondem a ajustes simples e pontuais, como correção ortográfica, substituição de palavras, acréscimo de pontuação ou retificação de erros de digitação.',
    placeholder: 'Ex.: Corrigir "soudado" para "soldado" no script do CAS',
    reward: 'Não gera medalhas, mas a aprovação conta no seu perfil para promoções.',
    medals: false,
    tone: {
      icon: 'bg-sky-500/12 text-sky-700 ring-sky-500/25 dark:text-sky-300',
      stripe: 'from-sky-400 to-sky-600',
      soft: 'bg-sky-500/8 ring-sky-500/20',
    },
  },
  {
    type: 'Sugestão',
    icon: Lightbulb,
    short: 'Mudança relevante em algo que já existe.',
    examples: 'Reestruturar um texto, acrescentar informação importante, melhoria visual significativa.',
    criteria:
      'Sugestões são consideradas quando promovem mudanças relevantes no conteúdo ou na organização do material. Isso inclui, por exemplo, reestruturações que tornem o texto mais claro, acréscimo de informações importantes ou melhorias visuais significativas. Alterações que não impactem diretamente a qualidade ou a compreensão do conteúdo poderão ser aceitas, mas não serão consideradas mudanças relevantes.',
    placeholder: 'Ex.: Reorganizar o script do CFS em etapas mais curtas',
    reward: 'Não gera medalhas, mas a aprovação conta no seu perfil para promoções.',
    medals: false,
    tone: {
      icon: 'bg-gold-400/15 text-gold-600 ring-gold-400/35 dark:text-gold-300',
      stripe: 'from-gold-300 to-gold-500',
      soft: 'bg-gold-400/8 ring-gold-400/25',
    },
  },
  {
    type: 'Projeto',
    icon: Rocket,
    short: 'Ideia original e inédita para a companhia.',
    examples: 'Nova ferramenta, sistema, metodologia ou abordagem.',
    criteria:
      'Projetos caracterizam-se pela apresentação de uma ideia original, sem fundamentação direta em materiais previamente existentes. Para que uma proposta seja classificada como projeto, deve representar uma inovação efetiva, como a criação de uma nova ferramenta, sistema, metodologia ou abordagem inédita. Alterações em materiais já estruturados, especialmente quando limitadas à formatação ou adaptação visual, não serão classificadas como projetos.',
    placeholder: 'Ex.: Criar um simulado online de revisão para os alunos do CAS',
    reward: 'Projeto aprovado rende 20 medalhas temporárias.',
    medals: true,
    tone: {
      icon: 'bg-brand-500/12 text-brand-700 ring-brand-500/25 dark:text-brand-300',
      stripe: 'from-brand-400 to-brand-700',
      soft: 'bg-brand-500/8 ring-brand-500/20',
    },
  },
];

export const typeInfo = (t: ProposalType) => TYPES.find((x) => x.type === t)!;
