// Sessão do fórum (Forumeiros). Só funciona com a página hospedada no domínio do fórum.

export function parseForumUsername(html: string): string | null {
  const match = html.match(/_userdata\["username"\]\s*=\s*"([^"]+)"/);
  const nick = match?.[1]?.trim() ?? '';
  return nick && nick !== 'Convidado' ? nick : null;
}

/** Nick logado no fórum, ou null. Lança erro só em falha de rede. */
export async function fetchForumUsername(): Promise<string | null> {
  const response = await fetch('/forum', { cache: 'no-store' });
  if (!response.ok) throw new Error(`Fórum respondeu ${response.status}`);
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
