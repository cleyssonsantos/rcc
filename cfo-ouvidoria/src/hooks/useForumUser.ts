import { useCallback, useEffect, useState } from 'react';
import { fetchForumUsername } from '../services/forum';

export type AuthState =
  | { status: 'loading' }
  | { status: 'ok'; nick: string }
  | { status: 'guest' }
  | { status: 'error' };

/** Quem está logado no fórum (a ouvidoria posta com a conta dessa pessoa). */
export function useForumUser() {
  const [state, setState] = useState<AuthState>({ status: 'loading' });
  const load = useCallback(async () => {
    setState({ status: 'loading' });
    try {
      const nick = await fetchForumUsername();
      setState(nick ? { status: 'ok', nick } : { status: 'guest' });
    } catch {
      setState({ status: 'error' });
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);
  return { state, retry: load };
}
