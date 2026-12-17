import {
  BookMarked,
  BookOpenText,
  ClipboardPen,
  History,
  LayoutDashboard,
  ScanText,
  UserSearch,
  type LucideIcon,
} from 'lucide-react';
import { ART } from './config';

export type ViewId = 'home' | 'classes' | 'reports' | 'history' | 'correction' | 'manual_prof' | 'consulta';

export interface NavItem {
  id: ViewId;
  label: string;
  short: string;
  description: string;
  icon: LucideIcon;
  art?: string;
}

export const NAV_ITEMS: Record<ViewId, NavItem> = {
  home: { id: 'home', label: 'Início', short: 'Início', description: 'Visão geral do seu painel', icon: LayoutDashboard, art: ART.home },
  classes: { id: 'classes', label: 'Aulas e Scripts', short: 'Aulas', description: 'Roteiros das disciplinas do CFO', icon: BookOpenText, art: ART.course },
  reports: { id: 'reports', label: 'Formulário de Postagem', short: 'Postar', description: 'Registre o resultado da aula', icon: ClipboardPen, art: ART.report },
  correction: { id: 'correction', label: 'Ferramenta de Correção', short: 'Correção', description: 'Verificação da atividade de BBCode', icon: ScanText, art: ART.correction },
  consulta: { id: 'consulta', label: 'Consultar Aluno', short: 'Consulta', description: 'Histórico de aulas e avaliações do aluno', icon: UserSearch },
  history: { id: 'history', label: 'Relatório de Aulas', short: 'Relatório', description: 'Histórico geral e ranking', icon: History, art: ART.history },
  manual_prof: { id: 'manual_prof', label: 'Manual do Professor', short: 'Manual', description: 'Normas e diretrizes de aplicação', icon: BookMarked, art: ART.professor },
};

export const NAV_SECTIONS: { label: string; items: ViewId[] }[] = [
  { label: 'Geral', items: ['home'] },
  { label: 'Aplicação', items: ['classes', 'reports', 'correction'] },
  { label: 'Acompanhamento', items: ['consulta', 'history'] },
  { label: 'Documentação', items: ['manual_prof'] },
];

export interface Route {
  view: ViewId;
  param?: string;
}

// Hashes antigos (#report, #classes, #history, #correction, #manual) continuam valendo.
const HASH_BY_VIEW: Record<ViewId, string> = {
  home: '',
  classes: 'classes',
  reports: 'report',
  history: 'history',
  correction: 'correction',
  manual_prof: 'manual',
  consulta: 'consulta',
};

export function parseHash(hash: string): Route {
  let raw = hash.replace(/^#\/?/, '');
  try {
    raw = decodeURIComponent(raw);
  } catch {
    /* mantém cru */
  }
  const slash = raw.indexOf('/');
  const head = (slash === -1 ? raw : raw.slice(0, slash)).toLowerCase();
  const param = slash === -1 ? undefined : raw.slice(slash + 1).trim() || undefined;
  switch (head) {
    case 'report':
    case 'reports':
      return { view: 'reports' };
    case 'classes':
      return { view: 'classes', param };
    case 'history':
      return { view: 'history', param };
    case 'correction':
      return { view: 'correction' };
    case 'manual':
      return { view: 'manual_prof' };
    case 'consulta':
      return { view: 'consulta', param };
    default:
      return { view: 'home' };
  }
}

export function toHash(route: Route): string {
  const base = HASH_BY_VIEW[route.view];
  if (!base) return '';
  return route.param ? `${base}/${encodeURIComponent(route.param)}` : base;
}
