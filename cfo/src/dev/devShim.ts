// SÓ EM DEV (npm run dev) E NA DEMONSTRAÇÃO (npm run build:demo). Nunca entra no build do fórum.
//
// Na demonstração: entra sem login (como "Visitante", ou ?as=Nick) e TODOS os envios são
// interceptados — o parâmetro live=1 é ignorado.
//
//   ?as=Nick[&role=Cargo]  finge que você está logado no fórum e autorizado na planilha
//   &live=1                MP, postagem no fórum e Macro vão de verdade (sem isso, ficam no Dev Outbox)
//   &fast=1                anti-spam de 1s em vez de 10s
//   &fail=Nick1,Nick2      as MPs para esses nicks falham (testar falha parcial)
//
// Worker (planilhas) e Firestore (consulta) sempre usam os dados reais.
import { GID, MACRO_URL } from '../config';
import './demo.css';

export interface OutboxItem {
  id: number;
  at: Date;
  kind: 'mp' | 'forum' | 'sheet';
  title: string;
  body: string;
}

export const OUTBOX_EVENT = 'cfo:dev-outbox';
const outbox: OutboxItem[] = [];
let nextId = 1;
export const getOutbox = (): readonly OutboxItem[] => outbox;
export function clearOutbox() {
  outbox.length = 0;
  window.dispatchEvent(new Event(OUTBOX_EVENT));
}
function record(kind: OutboxItem['kind'], title: string, body: string) {
  outbox.unshift({ id: nextId++, at: new Date(), kind, title, body });
  window.dispatchEvent(new Event(OUTBOX_EVENT));
  console.log(`%c[DEV OUTBOX] ${kind}: ${title}`, 'color:#fbbf24;font-weight:bold', '\n' + body);
}

export const IS_DEMO = import.meta.env.MODE === 'demo';
const qs = new URLSearchParams(location.search);
const nick = qs.get('as') || (IS_DEMO ? 'Visitante' : null);
const role = qs.get('role') || (IS_DEMO ? 'Demonstração' : 'Comandante (DEV)');
const live = !IS_DEMO && qs.get('live') === '1';
const failFor = new Set((qs.get('fail') || '').split(',').map((n) => n.trim().toLowerCase()).filter(Boolean));
if (qs.get('fast') === '1') (globalThis as { __CFO_ANTISPAM__?: number }).__CFO_ANTISPAM__ = 1;

if (nick) {
  console.log(`%c[DEV LOGIN] entrando como ${nick} (${role})${live ? ' — MODO LIVE' : ''}`, 'color:#fbbf24;font-weight:bold');
  try {
    localStorage.setItem('cfo_user', JSON.stringify({ nickname: nick, role }));
  } catch {
    /* ignore */
  }
}

const html = (body: string) => new Response(body, { status: 200, headers: { 'Content-Type': 'text/html' } });
const delay = <T,>(value: T, ms = 350) => new Promise<T>((r) => setTimeout(() => r(value), ms));
const field = (body: BodyInit | null | undefined, name: string) => (body instanceof FormData ? String(body.get(name) ?? '') : '');

const realFetch = window.fetch.bind(window);
window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
  const method = (init?.method || 'GET').toUpperCase();
  let path = url;
  try {
    path = new URL(url, location.href).pathname;
  } catch {
    /* ignore */
  }

  if (nick) {
    if (path === '/forum') return html(`<script>_userdata["username"]="${nick}";</script>`);
    if (url.includes(`gid=${GID.auth}`)) return new Response(`${role}\t${nick}`, { status: 200 });
  }

  if (!live) {
    if (path === '/privmsg' && method === 'GET') {
      return delay(html('<form action="/privmsg" method="post"><input type="hidden" name="folder" value="inbox"><input name="username[]"><input name="subject"><textarea name="message"></textarea><input type="submit" name="post" value="Enviar"></form>'));
    }
    if (path === '/privmsg' && method === 'POST') {
      const to = field(init?.body, 'username[]') || field(init?.body, 'username');
      if (failFor.has(to.toLowerCase())) return delay(html('Este usuário não existe.'));
      record('mp', `MP para ${to} — ${field(init?.body, 'subject')}`, field(init?.body, 'message'));
      return delay(html('Sua mensagem foi enviada.'));
    }
    if (path === '/post' && method === 'GET') {
      return delay(html('<form action="/post" method="post"><input type="hidden" name="tid" value="dev"><textarea name="message"></textarea><input type="submit" name="post" value="Enviar"></form>'));
    }
    if (path === '/post' && method === 'POST') {
      record('forum', `Resposta no tópico ${field(init?.body, 't')}`, field(init?.body, 'message'));
      return delay(html('Sua mensagem foi registrada.'));
    }
    if (url.startsWith(MACRO_URL) && method === 'POST') {
      let pretty = String(init?.body ?? '');
      try {
        pretty = JSON.stringify(JSON.parse(pretty), null, 2);
      } catch {
        /* ignore */
      }
      record('sheet', 'Macro: append_row na planilha', pretty);
      return delay(new Response('{"status":"success"}', { status: 200 }));
    }
  }

  return realFetch(input, init);
};
