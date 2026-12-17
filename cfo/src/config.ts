// Configuração central da Central de Aplicação do CFO.
// Tudo que depende de infraestrutura externa (planilhas, Macro, Firebase, fórum)
// fica aqui para poder ser trocado sem mexer no resto do código.

export const APP = {
  name: 'Central de Aplicação',
  org: 'Centro de Formação de Oficiais',
  short: 'CFO',
  corporation: 'Polícia Militar Revolução Contra o Crime • PMRCC',
  author: 'SrgCleysson',
  version: '2.0',
} as const;

// --- Leitura das planilhas (Worker que devolve as abas em TSV) ---
export const WORKER_URL = 'https://api-professor-dashboard.brendonhbrcc.workers.dev/';

// --- Escrita no histórico (Google Apps Script) ---
export const MACRO_URL =
  'https://script.google.com/macros/s/AKfycbx5Go-UGIcQvyA3vefhhl5Rc6-930cG9LsCRb1JPKzTHN5dNfBUCsD063K5RCyANGplEA/exec';

// --- Abas (gid) da planilha ---
export const GID = {
  auth: '1512246214',
  history: '552818815',
  ranking: '726989113',
  manual: '2125629446',
  slideshow: '661060277',
  notices: '1523373356',
  initProcedures: '182309842',
} as const;

// --- Fórum ---
/** Tópico onde a Ferramenta de Correção posta o resultado da atividade. */
export const FORUM_REPORT_TOPIC_ID = 38888;
export const HISTORY_SHEET_URL =
  'https://docs.google.com/spreadsheets/d/1EgYrWXVYAqy_7Xpzou7kz2Ll4OZreFA92H1UJle3M9k/edit?gid=1278774364#gid=1278774364';
export const CONSULTA_BACKUP_URL = 'https://www.policiarcc.com/t36929-cfo-registro-de-aulas';

/** Espera entre MPs para vários destinatários (anti-flood do fórum). */
export const ANTI_SPAM_SECONDS = 10;
/** Intervalo da revalidação da sessão do fórum. */
export const SESSION_CHECK_MS = 30_000;

// --- Consulta de Aulas (Firestore, leitura pública via REST) ---
export const FIREBASE = {
  apiKey: 'AIzaSyDrc3DLn2JEPTeSKDcqHfW1W8DPv7ULljk',
  projectId: 'cfo-rcc',
} as const;

// --- Imagens ---
export const LOGO_URL = 'https://i.imgur.com/7Q1KoaM.png';
export const ART = {
  course: 'https://i.imgur.com/N03iLnL.png',
  professor: 'https://i.imgur.com/85pC8ek.png',
  home: 'https://i.imgur.com/3zN40MT.png',
  report: 'https://i.imgur.com/bYLcRqs.png',
  history: 'https://i.imgur.com/crHNfQF.png',
  trophy: 'https://i.imgur.com/poHdvN7.png',
  correction: 'https://i.imgur.com/SgjBp7C.png',
  privateMessage: 'https://i.imgur.com/olTorAq.png',
  attention: 'https://i.imgur.com/Nzo9Lg1.png',
  studentPlaceholder: 'https://i.imgur.com/lt3EUPf.png',
} as const;

export type LessonId = 'admin' | 'mil_sci' | 'mil_career' | 'practice';

export interface LessonDef {
  id: LessonId;
  name: string;
  gid: string;
  description: string;
  icon: string;
}

export const CLASSES: readonly LessonDef[] = [
  {
    id: 'admin',
    name: 'Administração e Tecnologia do Fórum',
    gid: '0',
    description: 'Script da matéria Administração e Tecnologia do Fórum',
    icon: 'https://i.imgur.com/x8lj35t.png',
  },
  {
    id: 'mil_sci',
    name: 'Ciências Militares',
    gid: '971998757',
    description: 'Script da matéria Ciências Militares',
    icon: 'https://i.imgur.com/oO2aF2k.png',
  },
  {
    id: 'mil_career',
    name: 'Carreira Militar',
    gid: '303472444',
    description: 'Script da matéria Carreira Militar',
    icon: 'https://i.imgur.com/Na76QYn.png',
  },
  {
    id: 'practice',
    name: 'Práticas Militares e Legislação',
    gid: '1700831677',
    description: 'Script da matéria Práticas Militares e Legislação',
    icon: 'https://i.imgur.com/lR1RzIE.png',
  },
];

export interface FeedbackType {
  id: LessonId;
  name: string;
  maxScore: number;
}

export const CLASS_TYPES_FEEDBACK: readonly FeedbackType[] = [
  { id: 'admin', name: 'Administração e Tecnologia do Fórum', maxScore: 6 },
  { id: 'mil_sci', name: 'Ciências Militares', maxScore: 5 },
  { id: 'mil_career', name: 'Carreira Militar', maxScore: 5 },
  { id: 'practice', name: 'Práticas Militares e Legislação', maxScore: 4 },
];

export const findLesson = (id: string | undefined | null) => CLASSES.find((c) => c.id === id) ?? null;

export const habboHead = (nick: string) =>
  `https://www.habbo.com.br/habbo-imaging/avatarimage?user=${encodeURIComponent(nick)}&direction=3&head_direction=3&gesture=sml&size=m&headonly=1`;

export const habboBody = (nick: string) =>
  `https://www.habbo.com.br/habbo-imaging/avatarimage?user=${encodeURIComponent(nick)}&direction=2&head_direction=2&size=m`;
