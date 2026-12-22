import { useCallback, useEffect, useState } from 'react';
import { fetchLatestOrder, type OrderInfo } from '../services/forum';

export type OrderState =
  | { status: 'loading' }
  | { status: 'ok'; info: OrderInfo }
  | { status: 'none' }
  | { status: 'error'; message: string };

/** Último número de ordem do tópico (lido ao abrir e sob demanda). */
export function useOrder() {
  const [state, setState] = useState<OrderState>({ status: 'loading' });
  const refresh = useCallback(async (silent = false): Promise<OrderState> => {
    if (!silent) setState({ status: 'loading' });
    let next: OrderState;
    try {
      const info = await fetchLatestOrder();
      next = info ? { status: 'ok', info } : { status: 'none' };
    } catch (err) {
      next = { status: 'error', message: err instanceof Error ? err.message : 'Falha ao ler o tópico.' };
    }
    setState(next);
    return next;
  }, []);
  useEffect(() => {
    void refresh();
  }, [refresh]);
  return { state, refresh };
}
