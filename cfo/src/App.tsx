import { lazy, Suspense, useEffect } from 'react';
import { useAuth } from './hooks/useAuth';
import { useHashRoute } from './hooks/useHashRoute';
import { useTheme } from './hooks/useTheme';
import { ToastProvider } from './hooks/useToasts';
import { AuthScreen } from './features/auth/AuthScreen';
import { AppShell } from './components/layout/AppShell';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Spinner } from './components/ui/primitives';
import { ReportDraftProvider } from './features/report/draft';
import { prefetchAllViews, prefetchView, VIEWS } from './views';

const DevOutbox = import.meta.env.DEV || import.meta.env.MODE === 'demo' ? lazy(() => import('./dev/DevOutbox')) : null;

export default function App() {
  const { user, ready, status } = useAuth();
  const { theme, toggle } = useTheme();
  const { route, navigate } = useHashRoute();

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [route.view, route.param]);

  // Depois de entrar, baixa as outras telas em segundo plano (navegação instantânea).
  useEffect(() => {
    if (!ready) return;
    const idle = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 1200));
    idle(() => prefetchAllViews());
  }, [ready]);

  if (!ready || !user) {
    return (
      <>
        <AuthScreen status={status} />
        {DevOutbox && (
          <Suspense fallback={null}>
            <DevOutbox />
          </Suspense>
        )}
      </>
    );
  }

  const View = VIEWS[route.view];
  return (
    <ToastProvider>
      <ReportDraftProvider>
        <AppShell user={user} view={route.view} theme={theme} onToggleTheme={toggle} onNavigate={navigate} onPrefetch={prefetchView}>
          <ErrorBoundary resetKey={route.view}>
            <Suspense fallback={<Spinner label="Carregando" />}>
              <View user={user} param={route.param} navigate={navigate} />
            </Suspense>
          </ErrorBoundary>
        </AppShell>
        {DevOutbox && (
          <Suspense fallback={null}>
            <DevOutbox />
          </Suspense>
        )}
      </ReportDraftProvider>
    </ToastProvider>
  );
}
