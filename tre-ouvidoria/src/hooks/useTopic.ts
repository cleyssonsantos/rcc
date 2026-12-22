import { useCallback, useEffect, useState } from 'react';
import { fetchTopicState, NotConfiguredError, type TopicState } from '../services/forum';

export type TopicLoad =
  | { status: 'loading' }
  | { status: 'ok'; data: TopicState }
  | { status: 'unconfigured'; message: string }
  | { status: 'error'; message: string };

/** Última ordem e últimas propostas do tópico (lidos ao abrir e sob demanda). */
export function useTopic() {
  const [state, setState] = useState<TopicLoad>({ status: 'loading' });
  const refresh = useCallback(async (silent = false): Promise<TopicLoad> => {
    if (!silent) setState({ status: 'loading' });
    let next: TopicLoad;
    try {
      next = { status: 'ok', data: await fetchTopicState() };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Falha ao ler o tópico.';
      next = err instanceof NotConfiguredError ? { status: 'unconfigured', message } : { status: 'error', message };
    }
    setState(next);
    return next;
  }, []);
  useEffect(() => {
    void refresh();
  }, [refresh]);
  return { state, refresh };
}
