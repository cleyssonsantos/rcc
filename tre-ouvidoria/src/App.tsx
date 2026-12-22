import { lazy, Suspense } from 'react';
import { ToastProvider } from './hooks/useToasts';
import { useForumUser } from './hooks/useForumUser';
import { Gate } from './features/auth/Gate';
import { OuvidoriaPage } from './features/ouvidoria/OuvidoriaPage';

// Só em dev e na demonstração (no build do fórum vira null e o painel nem entra no bundle).
const DevOutbox = import.meta.env.DEV || import.meta.env.MODE === 'demo' ? lazy(() => import('./dev/DevOutbox')) : null;

export default function App() {
  const { state, retry } = useForumUser();
  return (
    <ToastProvider>
      {state.status === 'ok' ? <OuvidoriaPage nick={state.nick} /> : <Gate status={state.status} onRetry={retry} />}
      {DevOutbox && (
        <Suspense fallback={null}>
          <DevOutbox />
        </Suspense>
      )}
    </ToastProvider>
  );
}
