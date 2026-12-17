// Ações no próprio fórum (Forumeiros), usando a sessão do professor logado.
// Só funcionam com a página hospedada no domínio do fórum.

export function parseForumUsername(html: string): string | null {
  const match = html.match(/_userdata\["username"\]\s*=\s*"([^"]+)"/);
  return match && match[1] ? match[1] : null;
}

/** Nick logado no fórum, ou null. Lança erro só em falha de rede. */
export async function fetchForumUsername(): Promise<string | null> {
  const response = await fetch('/forum', { cache: 'no-store' });
  return parseForumUsername(await response.text());
}

export async function getForumUsername(): Promise<string | null> {
  try {
    return await fetchForumUsername();
  } catch (err) {
    console.error('Erro ao buscar username:', err);
    return null;
  }
}

export async function sendPrivateMessage(username: string, subject: string, message: string): Promise<boolean> {
  try {
    const composeResp = await fetch('/privmsg?mode=post', {
      credentials: 'same-origin',
      headers: { 'Cache-Control': 'no-store, no-cache' },
    });
    if (!composeResp.ok) return false;
    const dom = new DOMParser().parseFromString(await composeResp.text(), 'text/html');
    const form = dom.querySelector('form[action*="/privmsg"]');
    if (!form) {
      console.error('Formulário de MP não encontrado.');
      return false;
    }
    const formData = new FormData();
    let hasUsernameArrayField = false;
    form.querySelectorAll<HTMLInputElement>('input, textarea, select').forEach((el) => {
      const name = el.getAttribute('name');
      if (!name || name === 'message' || name === 'subject') return;
      if (name === 'username[]') hasUsernameArrayField = true;
      if ((el.type === 'checkbox' || el.type === 'radio') && !el.checked) return;
      if (el.type === 'submit') return;
      formData.append(name, el.value || '');
    });
    if (hasUsernameArrayField) formData.set('username[]', username);
    else formData.set('username', username);
    formData.set('subject', subject);
    formData.set('message', message);
    const submitBtn = form.querySelector<HTMLInputElement>('input[type="submit"][name="post"]');
    formData.set('post', submitBtn ? submitBtn.value : 'Enviar');
    const sendResp = await fetch(form.getAttribute('action') || '/privmsg', {
      method: 'POST',
      body: formData,
      credentials: 'same-origin',
    });
    if (!sendResp.ok) {
      console.error(`Erro no envio da MP: ${sendResp.status}`);
      return false;
    }
    const textLower = (await sendResp.text()).toLowerCase();
    if (textLower.includes('não existe') || textLower.includes('flood')) {
      console.error('Erro de Flood ou Usuário inexistente.');
      return false;
    }
    return true;
  } catch (error) {
    console.error('Exceção ao enviar MP:', error);
    return false;
  }
}

export async function postToForumTopic(topicId: number | string, message: string): Promise<true> {
  const loadResp = await fetch(`/post?t=${topicId}&mode=reply`, {
    credentials: 'same-origin',
    headers: { 'Cache-Control': 'no-store, no-cache' },
  });
  if (!loadResp.ok) throw new Error(`Erro ao carregar formulário (Status: ${loadResp.status})`);
  const dom = new DOMParser().parseFromString(await loadResp.text(), 'text/html');
  const form = dom.querySelector('form[action="/post"]');
  if (!form) throw new Error('Formulário de postagem não encontrado no DOM.');
  const formData = new FormData();
  form.querySelectorAll<HTMLInputElement>('input, textarea, select').forEach((el) => {
    const name = el.getAttribute('name');
    if (!name || name === 'message' || name === 'preview') return;
    if ((el.type === 'checkbox' || el.type === 'radio') && !el.checked) return;
    formData.append(name, el.value || '');
  });
  formData.set('message', message);
  formData.set('t', String(topicId));
  formData.set('mode', 'reply');
  if (!formData.has('post')) formData.set('post', 'Enviar');
  const sendResp = await fetch('/post', { method: 'POST', body: formData, credentials: 'same-origin' });
  if (!sendResp.ok) throw new Error(`Erro na requisição POST (Status: ${sendResp.status})`);
  const respText = (await sendResp.text()).toLowerCase();
  if (respText.includes('flood')) throw new Error('Flood detectado - aguarde antes de tentar novamente.');
  if (respText.includes('não existe') || respText.includes('tópico trancado')) throw new Error('Tópico inexistente ou trancado.');
  return true;
}

export interface BulkResult {
  sent: string[];
  failed: string[];
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function antiSpamSeconds(defaultSeconds: number): number {
  const override = (globalThis as { __CFO_ANTISPAM__?: number }).__CFO_ANTISPAM__;
  return typeof override === 'number' ? override : defaultSeconds;
}

/** Envia a mesma MP para vários nicks com a espera anti-spam entre eles. */
export async function sendBulkPrivateMessages(
  recipients: string[],
  subject: string,
  message: string,
  seconds: number,
  onProgress: (label: string) => void,
): Promise<BulkResult> {
  const result: BulkResult = { sent: [], failed: [] };
  const delay = antiSpamSeconds(seconds);
  for (let i = 0; i < recipients.length; i++) {
    const recipient = recipients[i];
    onProgress(`(${i + 1}/${recipients.length}) Enviando para ${recipient}...`);
    let ok = false;
    try {
      ok = await sendPrivateMessage(recipient, subject, message);
    } catch {
      ok = false;
    }
    (ok ? result.sent : result.failed).push(recipient);
    if (i < recipients.length - 1) {
      for (let s = delay; s > 0; s--) {
        onProgress(`Aguardando anti-spam... ${s}s`);
        await wait(1000);
      }
    }
  }
  return result;
}
