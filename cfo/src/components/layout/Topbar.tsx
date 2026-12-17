import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Menu, Moon, Search, Sun } from 'lucide-react';
import type { Theme } from '../../hooks/useTheme';
import type { NavItem } from '../../nav';
import type { CfoUser } from '../../services/sheets';
import { Avatar, Kbd } from '../ui/primitives';

interface TopbarProps {
  user: CfoUser;
  page: NavItem;
  theme: Theme;
  onToggleTheme: () => void;
  onOpenMenu: () => void;
  onSearchStudent: (nick: string) => void;
}

export function Topbar({ user, page, theme, onToggleTheme, onOpenMenu, onSearchStudent }: TopbarProps) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const nick = query.trim();
    if (!nick) return;
    onSearchStudent(nick);
    setQuery('');
    inputRef.current?.blur();
  };

  return (
    <header className="sticky top-0 z-40 flex h-16 items-center gap-3 border-b border-line bg-app/80 px-4 backdrop-blur-xl md:px-8">
      <button onClick={onOpenMenu} className="rounded-xl p-2 text-ink-2 hover:bg-sunken lg:hidden" aria-label="Abrir menu">
        <Menu className="size-5" />
      </button>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="truncate font-display text-base font-semibold tracking-wide text-ink uppercase md:text-lg">{page.label}</p>
          {/* só no build de demonstração (no build do fórum a condição vira false e some) */}
          {import.meta.env.MODE === 'demo' && (
            <span className="shrink-0 rounded-md bg-gold-400 px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-olive-950 uppercase" title="Versão de demonstração: os envios não saem de verdade">
              Demonstração
            </span>
          )}
        </div>
        <p className="hidden truncate text-xs text-ink-3 sm:block">{page.description}</p>
      </div>

      <form onSubmit={submit} className="hidden md:block" role="search">
        <div className="group relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-3" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Consultar aluno…"
            aria-label="Consultar aluno pelo nick"
            className="h-10 w-64 rounded-xl border border-line bg-card pr-16 pl-9 text-sm text-ink shadow-sm outline-none transition placeholder:text-ink-3 focus:w-80 focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15"
          />
          <span className="pointer-events-none absolute top-1/2 right-2.5 flex -translate-y-1/2 gap-1">
            <Kbd>Ctrl</Kbd>
            <Kbd>K</Kbd>
          </span>
        </div>
      </form>

      <button
        onClick={onToggleTheme}
        className="grid size-10 place-items-center rounded-xl border border-line bg-card text-ink-2 shadow-sm transition hover:text-ink"
        aria-label={theme === 'dark' ? 'Ativar tema claro' : 'Ativar tema escuro'}
        title={theme === 'dark' ? 'Tema claro' : 'Tema escuro'}
      >
        {theme === 'dark' ? <Sun className="size-[18px]" /> : <Moon className="size-[18px]" />}
      </button>
      <div className="hidden items-center gap-2.5 sm:flex lg:hidden xl:flex">
        <Avatar nick={user.nickname} size={40} />
      </div>
    </header>
  );
}
