// Cache em memória (por sessão) com "stale-while-revalidate":
// - dado fresco -> devolve direto;
// - dado velho -> devolve o velho na hora e atualiza em segundo plano;
// - requisições iguais em paralelo são unificadas.
import { useCallback, useEffect, useRef, useSyncExternalStore } from 'react';

interface Entry<T> {
  data?: T;
  error?: unknown;
  updatedAt: number;
  promise?: Promise<T>;
}

const store = new Map<string, Entry<unknown>>();
const listeners = new Map<string, Set<() => void>>();

function setEntry(key: string, entry: Entry<unknown>) {
  store.set(key, entry);
  listeners.get(key)?.forEach((l) => l());
}

export interface FetchOptions {
  /** idade máxima (ms) para considerar o dado fresco */
  ttl?: number;
  force?: boolean;
}

export function fetchCached<T>(key: string, fetcher: () => Promise<T>, { ttl = 5 * 60_000, force = false }: FetchOptions = {}): Promise<T> {
  const entry = store.get(key) as Entry<T> | undefined;
  if (entry?.promise) return entry.promise;
  if (!force && entry?.data !== undefined && Date.now() - entry.updatedAt < ttl) return Promise.resolve(entry.data);

  const promise = fetcher().then(
    (data) => {
      setEntry(key, { data, updatedAt: Date.now() });
      return data;
    },
    (error) => {
      const cur = store.get(key);
      setEntry(key, { data: cur?.data, error, updatedAt: cur?.updatedAt ?? 0 });
      throw error;
    },
  );
  setEntry(key, { ...entry, updatedAt: entry?.updatedAt ?? 0, promise });
  return promise;
}

export function prefetch<T>(key: string, fetcher: () => Promise<T>, ttl?: number) {
  fetchCached(key, fetcher, { ttl }).catch(() => {});
}

/** Marca como velhas as entradas cujo nome começa com `prefix`: a próxima leitura busca de novo (mostrando o dado antigo enquanto isso). */
export function markStale(prefix: string) {
  for (const [key, entry] of store) if (key.startsWith(prefix) && !entry.promise) store.set(key, { ...entry, updatedAt: 0 });
}

export interface QueryState<T> {
  data: T | undefined;
  error: unknown;
  loading: boolean;
  refreshing: boolean;
  refresh: () => Promise<T | undefined>;
}

/** O fetcher recebe `force: true` quando o usuário pede "Atualizar", para repassar a caches internos. */
export type QueryFetcher<T> = (ctx: { force: boolean }) => Promise<T>;

export function useCachedQuery<T>(key: string | null, fetcher: QueryFetcher<T>, options: FetchOptions = {}): QueryState<T> {
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;
  const ttl = options.ttl;

  const subscribe = useCallback(
    (cb: () => void) => {
      if (!key) return () => {};
      let set = listeners.get(key);
      if (!set) listeners.set(key, (set = new Set()));
      set.add(cb);
      return () => set!.delete(cb);
    },
    [key],
  );
  const entry = useSyncExternalStore(subscribe, () => (key ? (store.get(key) as Entry<T> | undefined) : undefined));

  useEffect(() => {
    if (key) fetchCached(key, () => fetcherRef.current({ force: false }), { ttl }).catch(() => {});
  }, [key, ttl]);

  const refresh = useCallback(async () => {
    if (!key) return undefined;
    try {
      return await fetchCached(key, () => fetcherRef.current({ force: true }), { force: true });
    } catch {
      return undefined;
    }
  }, [key]);

  const hasData = entry?.data !== undefined;
  return {
    data: entry?.data,
    error: hasData ? undefined : entry?.error,
    loading: !!key && !hasData && !entry?.error,
    refreshing: !!entry?.promise,
    refresh,
  };
}
