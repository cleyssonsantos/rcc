// Ações no próprio fórum (Forumeiros), com a sessão de quem está logado.
// Só funcionam com a página hospedada no domínio do fórum (caminhos relativos).
import { TOPIC } from '../config';
import { offsetFromUrl, parseLatestOrder, previousPageOffsets } from '../lib/proposal';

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

async function fetchTopicPage(path: string): Promise<{ html: string; url: string }> {
  const response = await fetch(path, { cache: 'no-store', credentials: 'same-origin' });
  if (!response.ok) throw new Error(`Não foi possível abrir o tópico da ouvidoria (status ${response.status}).`);
  return { html: await response.text(), url: response.url || path };
}

export interface OrderInfo {
  /** maior número de ordem encontrado */
  latest: number;
  /** próximo número sugerido */
  next: number;
}

/**
 * Lê a última página do tópico e devolve o último número de ordem.
 * Se a última página só tiver respostas da liderança, volta até 2 páginas.
 * null = nenhum número encontrado (o usuário digita à mão).
 */
export async function fetchLatestOrder(): Promise<OrderInfo | null> {
  const first = await fetchTopicPage(`${TOPIC.path}?view=newest`);
  // visitante é redirecionado para /login (o tópico é restrito)
  if (/\/login\b/.test(first.url)) throw new Error('Sessão do fórum expirada. Entre no fórum de novo.');
  let latest = parseLatestOrder(first.html);
  if (latest === null) {
    const pages = previousPageOffsets(first.html, TOPIC.id, offsetFromUrl(first.url, TOPIC.id)).slice(0, 2);
    for (const offset of pages) {
      const path = offset === 0 ? TOPIC.path : TOPIC.path.replace(`/t${TOPIC.id}-`, `/t${TOPIC.id}p${offset}-`);
      latest = parseLatestOrder((await fetchTopicPage(path)).html);
      if (latest !== null) break;
    }
  }
  return latest === null ? null : { latest, next: latest + 1 };
}

/** Posta uma resposta no tópico, com os campos ocultos do formulário real (proteções do fórum). */
export async function postToForumTopic(topicId: number, message: string): Promise<void> {
  const loadResp = await fetch(`/post?t=${topicId}&mode=reply`, {
    credentials: 'same-origin',
    cache: 'no-store',
  });
  if (!loadResp.ok) throw new Error(`Não foi possível abrir o formulário de resposta (status ${loadResp.status}).`);
  const dom = new DOMParser().parseFromString(await loadResp.text(), 'text/html');
  const form = dom.querySelector('form[action="/post"], form[action^="/post"]');
  if (!form) {
    throw new Error('O fórum não mostrou o formulário de resposta. Confira se você está logado e se o tópico está aberto.');
  }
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
