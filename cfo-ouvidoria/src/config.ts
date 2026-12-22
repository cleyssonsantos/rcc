// Configuração central da Ouvidoria do CFO.

export const APP = {
  name: 'Ouvidoria',
  org: 'Centro de Formação de Oficiais',
  credits: 'Desenvolvido por SrgCleysson',
  rights: 'Todos os direitos reservados ao Centro de Formação de Oficiais',
} as const;

/** Brasão do CFO (o mesmo da Central de Aplicação). */
export const LOGO_URL = 'https://i.imgur.com/7Q1KoaM.png';

/** Tópico onde as propostas são postadas. `path` é usado nas leituras (mesmo domínio do fórum). */
export const TOPIC = {
  id: 24419,
  path: '/t24419-cfo-ouvidoria',
  url: 'https://www.policiarcc.com/t24419-cfo-ouvidoria',
} as const;

export const FORUM_URL = 'https://www.policiarcc.com';

export const habboHead = (nick: string) =>
  `https://www.habbo.com.br/habbo-imaging/avatarimage?user=${encodeURIComponent(nick)}&direction=3&head_direction=3&gesture=sml&size=m&headonly=1`;

export const habboBody = (nick: string) =>
  `https://www.habbo.com.br/habbo-imaging/avatarimage?user=${encodeURIComponent(nick)}&direction=2&head_direction=3&gesture=sml&size=l`;

/** Rascunho salvo automaticamente no navegador. */
export const DRAFT_KEY = 'cfo_ouvidoria_rascunho';
