import { useCallback, useEffect, useState } from 'react';
import { fetchMinistry, type MinistryMember } from '../services/ministry';

export type MinistryLoad = { status: 'loading' } | { status: 'ok'; members: MinistryMember[] } | { status: 'error'; message: string };

/** Destinatários das MPs de propostas sigilosas. */
export function useMinistry() {
  const [state, setState] = useState<MinistryLoad>({ status: 'loading' });
  const load = useCallback(async () => {
    setState({ status: 'loading' });
    try {
      setState({ status: 'ok', members: await fetchMinistry() });
    } catch (err) {
      setState({ status: 'error', message: err instanceof Error ? err.message : 'Falha ao ler a planilha.' });
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);
  return { state, retry: load };
}
