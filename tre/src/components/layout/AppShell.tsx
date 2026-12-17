import { useEffect, useState, type ReactNode } from 'react';
import { useStoredState, type Theme } from '../../hooks/useTheme';
import { NAV_ITEMS, type ViewId } from '../../nav';
import type { TreUser } from '../../hooks/useAuth';
import { APP } from '../../config';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';

interface AppShellProps {
  user: TreUser;
  view: ViewId;
  theme: Theme;
  onToggleTheme: () => void;
  onNavigate: (view: ViewId, param?: string) => void;
  onPrefetch: (view: ViewId) => void;
  children: ReactNode;
}

export function AppShell({ user, view, theme, onToggleTheme, onNavigate, onPrefetch, children }: AppShellProps) {
  const [collapsed, setCollapsed] = useStoredState('tre_sidebar_collapsed', false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => setMobileOpen(false), [view]);
  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
  }, [mobileOpen]);

  return (
    <div className="flex min-h-screen">
      <div className="sticky top-0 hidden h-screen shrink-0 lg:block">
        <Sidebar user={user} current={view} onNavigate={onNavigate} collapsed={collapsed} onToggleCollapsed={() => setCollapsed((c) => !c)} onPrefetch={onPrefetch} />
      </div>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 animate-fade-in bg-carbon-950/60 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
          <div className="absolute inset-y-0 left-0 animate-fade-up shadow-2xl">
            <Sidebar user={user} current={view} onNavigate={onNavigate} collapsed={false} mobile onClose={() => setMobileOpen(false)} onPrefetch={onPrefetch} />
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          user={user}
          page={NAV_ITEMS[view]}
          theme={theme}
          onToggleTheme={onToggleTheme}
          onOpenMenu={() => setMobileOpen(true)}
          onSearchStudent={(nick) => onNavigate('consulta', nick)}
        />
        <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 md:px-8 md:py-8">{children}</main>
        <footer className="border-t border-line px-4 py-5 md:px-8">
          <div className="mx-auto flex max-w-[1400px] flex-col items-center justify-between gap-2 text-[11px] text-ink-3 sm:flex-row">
            <span>
              © {new Date().getFullYear()} {APP.org} · {APP.corporation}
            </span>
            <span className="text-center sm:text-right">
              Desenvolvido por <strong className="font-semibold text-brand-700 dark:text-brand-400">{APP.author}</strong> · Idealizado por {APP.idealizers}
            </span>
          </div>
        </footer>
      </div>
    </div>
  );
}
