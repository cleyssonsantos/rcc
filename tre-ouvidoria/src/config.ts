// Configuração central da Ouvidoria dos Treinadores.
// Os itens marcados com CONFIGURAR precisam ser preenchidos antes de colocar no fórum
// (o passo a passo está no DOCUMENTACAO.md, seção "Configuração para o fórum").
import logoUrl from './assets/tre-logo.webp';

export const APP = {
  name: 'Ouvidoria',
  org: 'Companhia dos Treinadores',
  credits: 'Desenvolvido por SrgCleysson',
  rights: 'Todos os direitos reservados à Companhia dos Treinadores',
} as const;

export const LOGO_URL = logoUrl;
export const FORUM_URL = 'https://www.policiarcc.com';

// Em dev e na demonstração o fórum é simulado, então usam um tópico fictício.
const SIMULATED = import.meta.env.DEV || __DEMO__;

export interface TopicConfig {
  /** número do tópico (o "24419" de /t24419-...) */
  id: number;
  /** caminho do tópico no fórum, ex.: /t12345-tre-ouvidoria */
  path: string;
}

/**
 * CONFIGURAR: tópico da ouvidoria dos treinadores, onde as propostas são postadas.
 * Ex.: { id: 12345, path: '/t12345-tre-ouvidoria' }. null = ainda não configurado.
 */
const FORUM_TOPIC: TopicConfig | null = null;

export const TOPIC: TopicConfig | null = SIMULATED ? { id: 40000, path: '/t40000-tre-ouvidoria' } : FORUM_TOPIC;
export const topicUrl = (t: TopicConfig | null = TOPIC) => (t ? FORUM_URL + t.path : FORUM_URL);

/**
 * CONFIGURAR: planilha com o Ministério dos Treinadores, que recebe por MP as propostas
 * sigilosas. Aba com os nicks na coluna A e o cargo (opcional) na coluna B; a linha 1 é o
 * cabeçalho. A planilha precisa estar compartilhada como "qualquer pessoa com o link: leitor".
 * id = o código entre /d/ e /edit no endereço da planilha.
 */
export const MINISTRY_SHEET = { id: SIMULATED ? 'demo-ministerio' : '', tab: 'Ministério' };

/** Lista usada se a planilha não estiver configurada (nicks fixos no código). */
export const MINISTRY_FALLBACK: { nick: string; role?: string }[] = [];

/**
 * Proposta sigilosa: além das MPs, posta no tópico um aviso SEM o conteúdo (só nickname,
 * ordem, tipo e tema), para o número de ordem ficar registrado e ninguém repetir.
 * false = só manda as MPs.
 */
export const PUBLIC_NOTICE_FOR_MP = true;

/** Título da MP, como manda a regra do tópico: [TRE] Ouvidoria - Ordem: "número da ordem". */
export const mpSubject = (order: string) => `[TRE] Ouvidoria - Ordem: ${order}`;

/** Espera entre uma MP e outra (anti-flood do fórum), em segundos. */
export const MP_INTERVAL_S = SIMULATED ? 2 : 10;

export const habboHead = (nick: string) =>
  `https://www.habbo.com.br/habbo-imaging/avatarimage?user=${encodeURIComponent(nick)}&direction=3&head_direction=3&gesture=sml&size=m&headonly=1`;

/** Rascunho salvo automaticamente no navegador. */
export const DRAFT_KEY = 'tre_ouvidoria_rascunho';
