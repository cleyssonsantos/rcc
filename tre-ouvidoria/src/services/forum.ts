// Ações no próprio fórum (Forumeiros), com a sessão de quem está logado.
// Só funcionam com a página hospedada no domínio do fórum (caminhos relativos).
import { TOPIC, type TopicConfig } from '../config';
import { offsetFromUrl, parseLatestOrder, parseProposals, previousPageOffsets, type ProposalSummary } from '../lib/proposal';

export function parseForumUsername(html: string): string | null {
  const match = html.match(/_userdata\["username"\]\s*=\s*"([^"]+)"/);
  const nick = match?.[1]?.trim();
  if (!nick || /^(convidado|anonymous|guest)$/i.test(nick)) return null;
  return nick;
}

/** Nick logado no fórum, ou null. Lança erro só em falha de rede. */
export async function fetchForumUsername(): Promise<string | null> {
  const response = await fetch('/forum', { cache: 'no-store', credentials: 'same-origin' });
  return parseForumUsername(await response.text());
}

export class NotConfiguredError extends Error {}

function requireTopic(): TopicConfig {
  if (!TOPIC) throw new NotConfiguredError('O tópico da ouvidoria ainda não foi configurado (veja a DOCUMENTACAO.md).');
  return TOPIC;
}

async function fetchPage(path: string): Promise<{ html: string; url: string }> {
  const response = await fetch(path, { cache: 'no-store', credentials: 'same-origin' });
  if (!response.ok) throw new Error(`Não foi possível abrir o tópico da ouvidoria (status ${response.status}).`);
  return { html: await response.text(), url: response.url || path };
}

export interface TopicState {
  /** maior ordem encontrada (null = nenhuma) */
  latest: number | null;
  /** quantos dígitos a ordem usa no tópico */
  width: number;
  next: number | null;
  /** propostas mais recentes, da maior ordem para a menor */
  proposals: ProposalSummary[];
}

/** Quantas propostas a página tenta mostrar em "Últimas propostas". */
const WANTED = 6;
/** Ordem com dois dígitos (01, 02…), como no exemplo da regra do tópico. */
const DEFAULT_WIDTH = 2;

/**
 * Lê a última página do tópico (e até 2 anteriores, se precisar) e devolve a última
 * ordem e as propostas mais recentes com os vereditos.
 */
export async function fetchTopicState(): Promise<TopicState> {
  const topic = requireTopic();
  const first = await fetchPage(`${topic.path}?view=newest`);
  // visitante é redirecionado para /login
  if (/\/login\b/.test(first.url)) throw new Error('Sessão do fórum expirada. Entre no fórum de novo.');
  let order = parseLatestOrder(first.html);
  const proposals = parseProposals(first.html);
  if (order === null || proposals.length < WANTED) {
    const pages = previousPageOffsets(first.html, topic.id, offsetFromUrl(first.url, topic.id)).slice(0, 2);
    for (const offset of pages) {
      const path = offset === 0 ? topic.path : topic.path.replace(`/t${topic.id}-`, `/t${topic.id}p${offset}-`);
      const { html } = await fetchPage(path);
      const older = parseLatestOrder(html);
      if (order === null) order = older;
      for (const p of parseProposals(html)) if (!proposals.some((x) => x.order === p.order)) proposals.push(p);
      if (order !== null && proposals.length >= WANTED) break;
    }
  }
  proposals.sort((a, b) => b.order - a.order);
  return {
    latest: order?.latest ?? null,
    width: order?.width ?? DEFAULT_WIDTH,
    next: order ? order.latest + 1 : null,
    proposals: proposals.slice(0, WANTED),
  };
}

/** Posta uma resposta no tópico, com os campos ocultos do formulário real (proteções do fórum). */
export async function postToForumTopic(message: string): Promise<void> {
  const topicId = requireTopic().id;
  const loadResp = await fetch(`/post?t=${topicId}&mode=reply`, { credentials: 'same-origin', cache: 'no-store' });
  if (!loadResp.ok) throw new Error(`Não foi possível abrir o formulário de resposta (status ${loadResp.status}).`);
  const dom = new DOMParser().parseFromString(await loadResp.text(), 'text/html');
  const form = dom.querySelector('form[action="/post"], form[action^="/post"]');
  if (!form) throw new Error('O fórum não mostrou o formulário de resposta. Confira se você está logado e se o tópico está aberto.');
  const formData = new FormData();
  form.querySelectorAll<HTMLInputElement>('input, textarea, select').forEach((el) => {
    const name = el.getAttribute('name');
    if (!name || name === 'message' || name === 'preview') return;
    if ((el.type === 'checkbox' || el.type === 'radio') && !el.checked) return;
    if (el.type === 'submit') return;
    formData.append(name, el.value || '');
  });
  formData.set('message', message);
  formData.set('t', String(topicId));
  formData.set('mode', 'reply');
  formData.set('post', 'Enviar');
  const sendResp = await fetch('/post', { method: 'POST', body: formData, credentials: 'same-origin' });
  if (!sendResp.ok) throw new Error(`O fórum recusou a postagem (status ${sendResp.status}).`);
  const text = (await sendResp.text()).toLowerCase();
  if (text.includes('flood')) throw new Error('O fórum pediu para aguardar antes de postar de novo (flood). Espere alguns segundos e tente outra vez.');
  if (text.includes('não existe') || text.includes('tópico trancado') || text.includes('topico trancado')) {
    throw new Error('O tópico da ouvidoria não existe ou está trancado.');
  }
}

/** Envia uma MP pelo formulário real do fórum (mesmo fluxo usado nas centrais do CFO). */
export async function sendPrivateMessage(username: string, subject: string, message: string): Promise<void> {
  const composeResp = await fetch('/privmsg?mode=post', { credentials: 'same-origin', cache: 'no-store' });
  if (!composeResp.ok) throw new Error(`Não foi possível abrir a tela de MP (status ${composeResp.status}).`);
  const dom = new DOMParser().parseFromString(await composeResp.text(), 'text/html');
  const form = dom.querySelector('form[action*="/privmsg"]');
  if (!form) throw new Error('O fórum não mostrou o formulário de MP.');
  const formData = new FormData();
  let hasUsernameArray = false;
  form.querySelectorAll<HTMLInputElement>('input, textarea, select').forEach((el) => {
    const name = el.getAttribute('name');
    if (!name || name === 'message' || name === 'subject') return;
    if (name === 'username[]') hasUsernameArray = true;
    if ((el.type === 'checkbox' || el.type === 'radio') && !el.checked) return;
    if (el.type === 'submit') return;
    formData.append(name, el.value || '');
  });
  if (hasUsernameArray) formData.set('username[]', username);
  else formData.set('username', username);
  formData.set('subject', subject);
  formData.set('message', message);
  const submit = form.querySelector<HTMLInputElement>('input[type="submit"][name="post"]');
  formData.set('post', submit ? submit.value : 'Enviar');
  const sendResp = await fetch(form.getAttribute('action') || '/privmsg', { method: 'POST', body: formData, credentials: 'same-origin' });
  if (!sendResp.ok) throw new Error(`O fórum recusou a MP (status ${sendResp.status}).`);
  const text = (await sendResp.text()).toLowerCase();
  if (text.includes('flood')) throw new Error('flood: o fórum pediu para aguardar.');
  if (text.includes('não existe')) throw new Error('usuário não existe.');
}
