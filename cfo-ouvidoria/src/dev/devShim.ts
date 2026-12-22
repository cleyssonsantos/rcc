// SÓ EM DEV (npm run dev) E NA DEMONSTRAÇÃO (npm run build:demo). Nunca entra no build do fórum.
//
//   ?as=Nick        finge que você está logado no fórum com esse nick (demo: "Visitante")
//   ?order=N        último número de ordem simulado no tópico (padrão 12)
//   ?fail=X         simula falhas, separadas por vírgula:
//                     order  (não consegue ler o tópico)
//                     none   (tópico sem nenhum número de ordem)
//                     race   (alguém publica enquanto você escreve: a cada leitura o número sobe)
//                     send   (a postagem cai na rede)
//                     flood  (o fórum responde "flood")
//
// Nada vai para o fórum: o tópico, o formulário de resposta e a postagem são simulados
// e o BBCode que seria publicado aparece no painel "Prévia de envios" / "Dev Outbox".
import { TOPIC } from '../config';

export interface OutboxItem {
  id: number;
  at: Date;
  title: string;
  body: string;
}

export const OUTBOX_EVENT = 'cfo-ouvidoria:dev-outbox';
export const IS_DEMO = import.meta.env.MODE === 'demo';

const outbox: OutboxItem[] = [];
let nextId = 1;
export const getOutbox = (): readonly OutboxItem[] => outbox;
export function clearOutbox() {
  outbox.length = 0;
  window.dispatchEvent(new Event(OUTBOX_EVENT));
}
function record(title: string, body: string) {
  outbox.unshift({ id: nextId++, at: new Date(), title, body });
  window.dispatchEvent(new Event(OUTBOX_EVENT));
  console.log(`%c[PRÉVIA] ${title}`, 'color:#fbbf24;font-weight:bold', '\n' + body);
}

const qs = new URLSearchParams(location.search);
const nick = (qs.get('as') || '').trim() || (IS_DEMO ? 'Visitante' : null);
const fail = new Set((qs.get('fail') || '').split(',').map((v) => v.trim().toLowerCase()));
let lastOrder = Math.max(0, Number(qs.get('order')) || 12);

if (nick) console.log(`%c[DEV LOGIN] entrando como ${nick}`, 'color:#fbbf24;font-weight:bold');

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const html = (body: string, status = 200) => new Response(body, { status, headers: { 'Content-Type': 'text/html; charset=utf-8' } });

function topicPage(): string {
  const posts = fail.has('none')
    ? ['<div class="postbody"><div class="content">Tópico aberto para as propostas.</div></div>']
    : [lastOrder - 2, lastOrder - 1, lastOrder]
        .filter((n) => n > 0)
        .map(
          (n) =>
            `<div class="postbody"><div class="content"><strong>Nick:</strong> Oficial${n}<br><strong>N&uacute;mero de ordem:</strong> ${n}<br>( ) Projeto  (X) Sugestão  ( ) Correção<br><strong>Síntese:</strong> Proposta de exemplo ${n}</div></div>`,
        );
  return `<!DOCTYPE html><html><body><script>_userdata["username"]="${nick ?? 'Convidado'}";</script>
    <div class="pagination"><a href="/t${TOPIC.id}-cfo-ouvidoria">1</a></div>${posts.join('\n')}</body></html>`;
}

const replyForm = () => `<!DOCTYPE html><html><body>
  <form action="/post" method="post" name="post" enctype="multipart/form-data">
    <input type="hidden" name="t" value="${TOPIC.id}"><input type="hidden" name="mode" value="reply">
    <input type="hidden" name="tid" value="demo-${Date.now()}"><input type="hidden" name="auth[]" value="demo">
    <textarea name="message"></textarea>
    <input type="checkbox" name="notify" value="1" checked><input type="checkbox" name="attach_sig" value="1">
    <input type="submit" name="preview" value="Pré-visualizar"><input type="submit" name="post" value="Enviar">
  </form></body></html>`;

const realFetch = window.fetch.bind(window);
window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
  const method = (init?.method || 'GET').toUpperCase();
  let parsed: URL | null = null;
  try {
    parsed = new URL(url, location.href);
  } catch {
    /* ignore */
  }
  const sameOrigin = parsed?.origin === location.origin;
  const path = sameOrigin ? parsed!.pathname : '';

  if (path === '/forum') return html(`<script>_userdata["username"]="${nick ?? 'Convidado'}";</script>`);

  if (path.startsWith(`/t${TOPIC.id}`)) {
    await wait(500);
    if (fail.has('order')) return html('<h1>Erro simulado</h1>', 500);
    if (fail.has('race')) lastOrder += 1;
    return html(topicPage());
  }

  if (path === '/post' && method === 'GET') {
    await wait(250);
    return html(replyForm());
  }

  if (path === '/post' && method === 'POST') {
    await wait(900);
    if (fail.has('send')) throw new TypeError('Failed to fetch (simulado)');
    if (fail.has('flood')) return html('<p>Flood control: aguarde alguns segundos.</p>');
    const body = init?.body instanceof FormData ? init.body : null;
    const message = String(body?.get('message') ?? '');
    const fields = body ? [...body.keys()].filter((k) => k !== 'message').join(', ') : '';
    const n = message.match(/N[úu]mero de ordem:\[\/b\]\s*(\d+)/)?.[1];
    if (n) lastOrder = Math.max(lastOrder, Number(n));
    record(`Resposta no tópico ${TOPIC.id}${n ? ` · Nº ${n}` : ''}`, `${message}\n\n— campos do formulário: ${fields}`);
    return html('<p>Sua mensagem foi registrada com sucesso.</p>');
  }

  return realFetch(input, init);
};
