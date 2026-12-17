// Configuração central da Central de Aplicação TRE.1 (Companhia dos Treinadores).
// Tudo que depende de infraestrutura externa (planilhas, Apps Script, fórum, System)
// fica aqui para poder ser trocado sem mexer no resto do código.
import logoUrl from './assets/tre-logo.webp';

export const APP = {
  name: 'Central de Aplicação',
  org: 'Companhia dos Treinadores',
  short: 'TRE.1',
  corporation: 'Polícia Militar Revolução Contra o Crime • PMRCC',
  author: 'SrgCleysson',
  idealizers: 'LeuzinBR, wesleythadeu_ e SrHemoke',
  version: '2.0',
} as const;

export const LOGO_URL = logoUrl;

// --- Registro das aplicações (Google Apps Script) ---
// O mesmo endereço grava a aplicação (POST) e devolve o ranking (GET).
export const APPLICATIONS_MACRO_URL =
  'https://script.google.com/macros/s/AKfycbxhhtB4r6ec-TeN4BFy80kAh2jqGT-FvZi0bN2iHLiXoxFt1A9akpE9Crf-4q2aMKKN8A/exec';

// --- Solicitações de retificação (Google Apps Script) ---
export const RECTIFICATION_MACRO_URL =
  'https://script.google.com/macros/s/AKfycbx_WLE0LbnW4cXZ2XTF3LTbJjp1n7c3C17h1jOGfI0IXIMe7FZYMDggmb1jbU_k8qIe/exec';

// --- Planilhas (leitura pública pela consulta "gviz" do Google, aba "Respostas") ---
export const SHEETS = {
  applications: {
    id: '170_29UlNLgWjdQ9ptCjL6HCPHjjqvVtGNuFq-YOjzmg',
    tab: 'Respostas',
    url: 'https://docs.google.com/spreadsheets/d/170_29UlNLgWjdQ9ptCjL6HCPHjjqvVtGNuFq-YOjzmg/edit?gid=2059821500#gid=2059821500',
  },
  rectifications: {
    id: '1BUGHgvvsPvwdQnotXHQBuvOzkVZRV5e-E75kqVcHzCA',
    tab: 'Respostas',
    url: 'https://docs.google.com/spreadsheets/d/1BUGHgvvsPvwdQnotXHQBuvOzkVZRV5e-E75kqVcHzCA/edit',
  },
} as const;

/** Valor fixo da coluna "PLANILHA" nas retificações enviadas por esta central. */
export const RECTIFICATION_SHEET_LABEL = 'Treinamentos Básicos (CAS e CFS)';

// --- Links externos ---
export const LINKS = {
  system: 'https://system.policercc.com.br/companhias/treinadores',
  systemHome: 'https://system.policercc.com.br/home',
  forumPost: 'https://www.policiarcc.com/h397-#post-tre1',
  postCentral: 'https://www.policiarcc.com/t31260-tre-1-central-de-postagens',
  regimento: 'https://www.policiarcc.com/t39256-tre-regimento-interno',
  codigoPenal: 'https://www.policiarcc.com/t39282-tre-codigo-penal-interno',
  scriptFixes: 'https://www.policiarcc.com/t39288-tre-correcoes-de-documentos-scripts',
} as const;

/** Intervalo da revalidação da sessão do fórum. */
export const SESSION_CHECK_MS = 30_000;

// --- Cursos ---
export type CourseId = 'CAS' | 'CFS';

export interface CourseDef {
  id: CourseId;
  name: string;
  audience: string;
  description: string;
  /** minutos mínimos entre o início e o registro: [aplicação normal, todos caíram] */
  minMinutes: readonly [number, number];
}

export const COURSES: Record<CourseId, CourseDef> = {
  CAS: {
    id: 'CAS',
    name: 'Curso de Aprimoramento de Soldados',
    audience: 'Soldados',
    description: 'Hierarquia, teste teórico, comandos apresente-se e dispensado e orientações da recepção.',
    minMinutes: [4, 2],
  },
  CFS: {
    id: 'CFS',
    name: 'Curso de Formação de Sargentos',
    audience: 'Sargentos',
    description: 'Funções do batalhão (AO, OG, CG e ACG), teste teórico e simulação no posto de Cabo da Guarda.',
    minMinutes: [7, 4],
  },
};

export const COURSE_IDS: readonly CourseId[] = ['CAS', 'CFS'];

export const findCourse = (id: string | undefined | null): CourseDef | null => {
  const key = (id ?? '').toUpperCase();
  return key === 'CAS' || key === 'CFS' ? COURSES[key] : null;
};

/** Máximo de alunos por aplicação. */
export const MAX_STUDENTS = 3;

export const habboHead = (nick: string) =>
  `https://www.habbo.com.br/habbo-imaging/avatarimage?user=${encodeURIComponent(nick)}&direction=3&head_direction=3&gesture=sml&size=m&headonly=1`;

export const habboBody = (nick: string) =>
  `https://www.habbo.com.br/habbo-imaging/avatarimage?user=${encodeURIComponent(nick)}&direction=2&head_direction=3&gesture=sml&size=l`;
