// Login automático pelo fórum: descobre o nick logado em /forum. O registro das
// aplicações sai sempre nesse nick. Revalida a sessão periodicamente.
import { useEffect, useRef, useState } from 'react';
import { SESSION_CHECK_MS } from '../config';
import { fetchForumUsername, getForumUsername } from '../services/forum';
import { sameNick } from '../lib/text';

export interface TreUser {
  nickname: string;
}

export type AuthStatus = 'identifying' | 'success' | 'denied_nologin' | 'session_ended';

const STORAGE_KEY = 'tre_user';

function readCachedUser(): TreUser | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as TreUser) : null;
    return parsed?.nickname ? parsed : null;
  } catch {
    return null;
  }
}

const clearCache = () => localStorage.removeItem(STORAGE_KEY);

export function useAuth() {
  const cached = useRef(readCachedUser());
  const [user, setUser] = useState<TreUser | null>(cached.current);
  const [ready, setReady] = useState(!!cached.current);
  const [status, setStatus] = useState<AuthStatus>(cached.current ? 'success' : 'identifying');

  // Autenticação inicial (com cache, a central abre na hora e confere em segundo plano)
  useEffect(() => {
    let cancelled = false;
    const hadCache = !!cached.current;
    (async () => {
      const nick = await getForumUsername();
      if (cancelled) return;
      if (!nick) {
        clearCache();
        setUser(null);
        setReady(false);
        setStatus('denied_nologin');
        return;
      }
      const found: TreUser = { nickname: nick };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(found));
      setUser(found);
      setStatus('success');
      if (hadCache) setReady(true);
      else setTimeout(() => !cancelled && setReady(true), 450);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Revalidação: a cada SESSION_CHECK_MS com a aba visível e ao voltar para a aba.
  // Falha de rede não derruba ninguém; só nick ausente/diferente.
  useEffect(() => {
    if (!ready || !user) return;
    let lastCheck = Date.now();
    let stopped = false;
    const check = async () => {
      if (stopped || document.visibilityState !== 'visible') return;
      lastCheck = Date.now();
      let nick: string | null;
      try {
        nick = await fetchForumUsername();
      } catch {
        return;
      }
      if (stopped) return;
      if (!nick || !sameNick(nick, user.nickname)) {
        clearCache();
        setReady(false);
        setUser(null);
        setStatus('session_ended');
      }
    };
    const interval = window.setInterval(check, SESSION_CHECK_MS);
    const onVisible = () => {
      if (document.visibilityState === 'visible' && Date.now() - lastCheck > 10_000) check();
    };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onVisible);
    return () => {
      stopped = true;
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onVisible);
    };
  }, [ready, user]);

  return { user, ready: ready && !!user, status };
}
