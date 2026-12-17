// Login automático pelo fórum: descobre o nick logado em /forum e confere na
// planilha de autorizados. Revalida a sessão periodicamente.
import { useEffect, useRef, useState } from 'react';
import { SESSION_CHECK_MS } from '../config';
import { fetchForumUsername, getForumUsername } from '../services/forum';
import { loginUser, type CfoUser } from '../services/sheets';
import { sameNick } from '../lib/text';

export type AuthStatus = 'identifying' | 'verifying' | 'success' | 'denied_nologin' | 'denied_permission' | 'session_ended';

const STORAGE_KEY = 'cfo_user';

function readCachedUser(): CfoUser | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as CfoUser) : null;
  } catch {
    return null;
  }
}

const clearCache = () => localStorage.removeItem(STORAGE_KEY);

export function useAuth() {
  const cached = useRef(readCachedUser());
  const [user, setUser] = useState<CfoUser | null>(cached.current);
  const [ready, setReady] = useState(!!cached.current);
  const [status, setStatus] = useState<AuthStatus>(cached.current ? 'success' : 'identifying');

  // Autenticação inicial
  useEffect(() => {
    let cancelled = false;
    const hadCache = !!cached.current;
    (async () => {
      const forumNick = await getForumUsername();
      if (cancelled) return;
      if (!forumNick) {
        clearCache();
        setUser(null);
        setReady(false);
        setStatus('denied_nologin');
        return;
      }
      if (!hadCache) setStatus('verifying');
      try {
        const found = await loginUser(forumNick);
        if (cancelled) return;
        if (found) {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(found));
          setUser(found);
          setStatus('success');
          if (hadCache) setReady(true);
          else setTimeout(() => !cancelled && setReady(true), 650);
        } else {
          clearCache();
          setUser(null);
          setReady(false);
          setStatus('denied_permission');
        }
      } catch (e) {
        console.error(e);
        if (cancelled) return;
        clearCache();
        setUser(null);
        setReady(false);
        setStatus('denied_permission');
      }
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
