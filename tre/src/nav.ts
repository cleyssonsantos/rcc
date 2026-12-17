import {
  BookOpenText,
  ClipboardCheck,
  FilePenLine,
  Gavel,
  History,
  LayoutDashboard,
  Laptop,
  MessagesSquare,
  Scale,
  Trophy,
  UserSearch,
  Wrench,
  type LucideIcon,
} from 'lucide-react';
import { LINKS } from './config';

export type ViewId = 'home' | 'classes' | 'register' | 'rectification' | 'consulta' | 'applications' | 'ranking';

export interface NavItem {
  id: ViewId;
  label: string;
  short: string;
  description: string;
  icon: LucideIcon;
}

export const NAV_ITEMS: Record<ViewId, NavItem> = {
  home: { id: 'home', label: 'Início', short: 'Início', description: 'Visão geral do seu painel', icon: LayoutDashboard },
  classes: { id: 'classes', label: 'Aulas e Scripts', short: 'Aulas', description: 'Roteiros do CAS e do CFS', icon: BookOpenText },
  register: { id: 'register', label: 'Registrar Aplicação', short: 'Registrar', description: 'Resultado dos alunos e envio para a planilha', icon: ClipboardCheck },
  rectification: { id: 'rectification', label: 'Retificações', short: 'Retificar', description: 'Correção de um registro já enviado', icon: FilePenLine },
  consulta: { id: 'consulta', label: 'Consultar Aluno', short: 'Consulta', description: 'Treinamentos que o aluno já fez', icon: UserSearch },
  applications: { id: 'applications', label: 'Minhas Aplicações', short: 'Aplicações', description: 'Seus registros e os mais recentes da companhia', icon: History },
  ranking: { id: 'ranking', label: 'Ranking', short: 'Ranking', description: 'Classificação dos treinadores', icon: Trophy },
};

export const NAV_SECTIONS: { label: string; items: ViewId[] }[] = [
  { label: 'Geral', items: ['home'] },
  { label: 'Aplicação', items: ['classes', 'register', 'rectification'] },
  { label: 'Acompanhamento', items: ['consulta', 'applications', 'ranking'] },
];

export interface ExternalLink {
  label: string;
  href: string;
  icon: LucideIcon;
}

export const EXTERNAL_LINKS: ExternalLink[] = [
  { label: 'Regimento Interno', href: LINKS.regimento, icon: Scale },
  { label: 'Código Penal Interno', href: LINKS.codigoPenal, icon: Gavel },
  { label: 'Central de Postagens', href: LINKS.postCentral, icon: MessagesSquare },
  { label: 'Correções de scripts', href: LINKS.scriptFixes, icon: Wrench },
  { label: 'RCCSystem', href: LINKS.system, icon: Laptop },
];

export interface Route {
  view: ViewId;
  param?: string;
}

const HASH_BY_VIEW: Record<ViewId, string> = {
  home: '',
  classes: 'aulas',
  register: 'registrar',
  rectification: 'retificacao',
  consulta: 'consulta',
  applications: 'aplicacoes',
  ranking: 'ranking',
};

const VIEW_BY_HASH: Record<string, ViewId> = Object.fromEntries(Object.entries(HASH_BY_VIEW).filter(([, h]) => h).map(([v, h]) => [h, v as ViewId]));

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
  const view = VIEW_BY_HASH[head];
  return view ? { view, param } : { view: 'home' };
}

export function toHash(route: Route): string {
  const base = HASH_BY_VIEW[route.view];
  if (!base) return '';
  return route.param ? `${base}/${encodeURIComponent(route.param)}` : base;
}
