// SÓ EM DEV (npm run dev) E NA DEMONSTRAÇÃO (npm run build:demo). Nunca entra no build do fórum.
//
//   ?as=Nick        finge que você está logado no fórum com esse nick (demo: "Visitante")
//   ?order=N        última ordem simulada no tópico (padrão 7, mostrada como 07)
//   ?fail=X         simula falhas, separadas por vírgula:
//                     order     (o tópico não abre)
//                     none      (tópico sem nenhuma proposta)
//                     race      (alguém posta enquanto você escreve: a cada leitura a ordem sobe)
//                     ministry  (a planilha do Ministério não abre)
//                     mp        (a 2ª MP falha)
//                     send      (a postagem cai na rede)
//                     flood     (o fórum responde "flood" na postagem)
//
// Tudo aqui é FICTÍCIO: tópico, propostas, vereditos e Ministério. Nada vai para o fórum;
// o que seria postado ou mandado por MP aparece no painel "Prévia de envios" / "Dev Outbox".
import { MINISTRY_SHEET, TOPIC } from '../config';

export interface OutboxItem {
  id: number;
  at: Date;
  kind: 'post' | 'mp';
  title: string;
  body: string;
}

export const OUTBOX_EVENT = 'tre-ouvidoria:dev-outbox';
export const IS_DEMO = import.meta.env.MODE === 'demo';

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
  console.log(`%c[PRÉVIA] ${title}`, 'color:#e96f73;font-weight:bold', '\n' + body);
}

const qs = new URLSearchParams(location.search);
const nick = (qs.get('as') || '').trim() || (IS_DEMO ? 'Visitante' : null);
const fail = new Set((qs.get('fail') || '').split(',').map((v) => v.trim().toLowerCase()));
const startOrder = Math.max(0, Number(qs.get('order')) || 7);

if (nick) console.log(`%c[DEV LOGIN] entrando como ${nick}`, 'color:#e96f73;font-weight:bold');

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const html = (body: string, status = 200) => new Response(body, { status, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// ---------- tópico fictício ----------
interface FakeProposal {
  order: number;
  authors: string;
  type: 'Projeto' | 'Sugestão' | 'Correção';
  theme: string;
  verdict: string;
}
const AUTHORS = ['Lucas.TRE', 'Bia-RCC', 'Kaio.Instrutor', 'Duda.Treinadora', 'Rafa.TRE', 'Nanda.RCC'];
const THEMES: [FakeProposal['type'], string][] = [
  ['Correção', 'Corrigir "soudado" para "soldado" no script do CAS'],
  ['Sugestão', 'Reorganizar o script do CFS em etapas mais curtas'],
  ['Projeto', 'Simulado online de revisão para os alunos do CAS'],
  ['Correção', 'Pontuação faltando no regimento interno, art. 12'],
  ['Sugestão', 'Incluir exemplos práticos na apostila de comandos'],
  ['Projeto', 'Quadro de conquistas para os treinadores do mês'],
  ['Sugestão', 'Padronizar as cores dos tópicos da companhia'],
];
const VERDICTS = ['Aprovado.', 'Reprovado.', 'Aprovado.', 'Aguardando análise.', 'Aprovado.'];

const proposals: FakeProposal[] = fail.has('none')
  ? []
  : Array.from({ length: Math.min(startOrder, 7) }, (_, i) => {
      const order = startOrder - i;
      const [type, theme] = THEMES[i % THEMES.length];
      return {
        order,
        authors: i === 2 && nick ? nick : i === 4 ? `${AUTHORS[1]} / ${AUTHORS[3]}` : AUTHORS[i % AUTHORS.length],
        type,
        theme,
        verdict: i < 2 ? 'Aguardando análise.' : VERDICTS[i % VERDICTS.length],
      };
    }).filter((p) => p.order > 0);

const pad = (n: number) => String(n).padStart(2, '0');
const typeLine = (t: FakeProposal['type']) => (['Projeto', 'Sugestão', 'Correção'] as const).map((x) => `(${x === t ? 'X' : ' '}) ${x}`).join(' ');
const verdictHtml = (v: string) =>
  /aprovad/i.test(v) ? `<span style="color:#15803d">${v}</span>` : /reprovad/i.test(v) ? `<span style="color:#b91c1c">${v}</span>` : v;

function topicPage(): string {
  const model = `<div class="postbody"><div class="content"><h2>OUVIDORIA</h2>
    <strong>Nickname:</strong> ${esc(nick ?? 'Convidado')}<br><strong>Ordem:</strong> Valor da última ordem acrescido de uma unidade.<br>
    <strong>Tipo de envio: </strong>( ) Projeto ( ) Sugestão<br><strong>Tema: </strong>Breve resumo da proposta.<br>
    <strong>Proposta:</strong> Descrição da proposta e anexos.<br><strong>Veredito:</strong> Aguardando análise.</div></div>`;
  const posts = [...proposals]
    .sort((a, b) => a.order - b.order)
    .map(
      (p) => `<div class="postbody"><div class="content">
      <strong>Nickname:</strong> ${esc(p.authors)}<br><strong>Ordem:</strong> ${pad(p.order)}<br>
      <strong>Tipo de envio: </strong>${typeLine(p.type)}<br><strong>Tema: </strong>${esc(p.theme)}<br>
      <strong>Proposta:</strong> Texto fictício da proposta.<br><br><strong>Veredito:</strong> ${verdictHtml(p.verdict)}</div></div>
      ${/aprovad/i.test(p.verdict) ? `<div class="postbody"><div class="content">Proposta ${pad(p.order)} aprovada. Parabéns!</div></div>` : ''}`,
    );
  return `<!DOCTYPE html><html><body><script>_userdata["username"]="${esc(nick ?? 'Convidado')}";</script>
    <div class="pagination"><a href="${TOPIC?.path ?? ''}">1</a></div>${model}${posts.join('\n')}</body></html>`;
}

const replyForm = () => `<!DOCTYPE html><html><body>
  <form action="/post" method="post" name="post"><input type="hidden" name="t" value="${TOPIC?.id ?? 0}"><input type="hidden" name="mode" value="reply">
  <input type="hidden" name="tid" value="demo-${Date.now()}"><input type="hidden" name="auth[]" value="demo"><textarea name="message"></textarea>
  <input type="checkbox" name="notify" value="1" checked><input type="submit" name="preview" value="Pré-visualizar"><input type="submit" name="post" value="Enviar"></form></body></html>`;

const pmForm = () => `<!DOCTYPE html><html><body>
  <form action="/privmsg" method="post" name="post"><input type="text" name="username[]" value=""><input type="hidden" name="mode" value="post">
  <input type="hidden" name="folder" value="inbox"><input type="hidden" name="tid" value="demo-${Date.now()}"><input type="text" name="subject">
  <textarea name="message"></textarea><input type="submit" name="post" value="Enviar"></form></body></html>`;

const MINISTRY_CSV = '"Nick","Cargo"\n"Ministro.TRE","Ministro dos Treinadores"\n"ViceMinistra.TRE","Vice-ministra"\n"Secretario.TRE","Secretário"\n';

let mpCount = 0;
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
  const path = parsed?.origin === location.origin ? parsed.pathname : '';
  const body = init?.body instanceof FormData ? init.body : null;

  if (path === '/forum') return html(`<script>_userdata["username"]="${esc(nick ?? 'Convidado')}";</script>`);

  if (TOPIC && path.startsWith(`/t${TOPIC.id}`)) {
    await wait(500);
    if (fail.has('order')) return html('<h1>Erro simulado</h1>', 500);
    if (fail.has('race')) {
      const top = Math.max(0, ...proposals.map((p) => p.order));
      proposals.push({ order: top + 1, authors: 'Rafa.TRE', type: 'Sugestão', theme: 'Proposta postada enquanto você escrevia', verdict: 'Aguardando análise.' });
    }
    return html(topicPage());
  }

  if (parsed?.hostname === 'docs.google.com' && parsed.pathname.includes(`/d/${MINISTRY_SHEET.id}/`)) {
    await wait(350);
    if (fail.has('ministry')) return new Response('<html>erro simulado</html>', { status: 200 });
    return new Response(MINISTRY_CSV, { status: 200, headers: { 'Content-Type': 'text/csv' } });
  }

  if (path === '/post' && method === 'GET') {
    await wait(250);
    return html(replyForm());
  }
  if (path === '/post' && method === 'POST') {
    await wait(900);
    if (fail.has('send')) throw new TypeError('Failed to fetch (simulado)');
    if (fail.has('flood')) return html('<p>Flood control: aguarde alguns segundos.</p>');
    const message = String(body?.get('message') ?? '');
    const order = Number(message.match(/Ordem:\[\/b\]\s*(\d+)/)?.[1] ?? 0);
    const type = (message.match(/\(X\) (Projeto|Sugestão|Correção)/)?.[1] ?? 'Sugestão') as FakeProposal['type'];
    if (order) {
      proposals.push({
        order,
        authors: message.match(/Nickname:\[\/b\] ([^\n]*)/)?.[1] ?? nick ?? '',
        type,
        theme: message.match(/Tema: \[\/b\]([^\n]*)/)?.[1] ?? '',
        verdict: 'Aguardando análise.',
      });
    }
    record('post', `Post no tópico${order ? ` · ordem ${pad(order)}` : ''}`, message);
    return html('<p>Sua mensagem foi registrada com sucesso.</p>');
  }

  if (path === '/privmsg' && method === 'GET') {
    await wait(200);
    return html(pmForm());
  }
  if (path === '/privmsg' && method === 'POST') {
    await wait(600);
    mpCount += 1;
    const to = String(body?.get('username[]') ?? body?.get('username') ?? '');
    if (fail.has('mp') && mpCount === 2) return html('<p>Flood control: aguarde.</p>');
    record('mp', `MP para ${to} · ${String(body?.get('subject') ?? '')}`, String(body?.get('message') ?? ''));
    return html('<p>Sua mensagem foi enviada com sucesso.</p>');
  }

  return realFetch(input, init);
};
