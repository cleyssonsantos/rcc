import { ExternalLink, PanelLeftClose, PanelLeftOpen, X } from 'lucide-react';
import { APP } from '../../config';
import { cn } from '../../lib/cn';
import { EXTERNAL_LINKS, NAV_ITEMS, NAV_SECTIONS, type ViewId } from '../../nav';
import type { TreUser } from '../../hooks/useAuth';
import { BrandLockup } from '../BrandLockup';
import { Avatar } from '../ui/primitives';

interface SidebarProps {
  user: TreUser;
  current: ViewId;
  onNavigate: (view: ViewId) => void;
  collapsed: boolean;
  onToggleCollapsed?: () => void;
  mobile?: boolean;
  onClose?: () => void;
  onPrefetch?: (view: ViewId) => void;
}

export function Sidebar({ user, current, onNavigate, collapsed, onToggleCollapsed, mobile, onClose, onPrefetch }: SidebarProps) {
  const isCollapsed = collapsed && !mobile;
  return (
    <aside
      className={cn(
        'military-grid relative flex h-full flex-col bg-carbon-900 text-white',
        'before:pointer-events-none before:absolute before:inset-0 before:bg-gradient-to-b before:from-brand-900/45 before:via-transparent before:to-carbon-950/85',
        isCollapsed ? 'w-[84px]' : 'w-[272px]',
        'transition-[width] duration-300',
      )}
    >
      <div className={cn('relative flex h-20 shrink-0 items-center border-b border-white/[0.06]', isCollapsed ? 'justify-center px-2' : 'justify-between px-5')}>
        <button onClick={() => onNavigate('home')} className="rounded-xl" aria-label="Ir para o início">
          <BrandLockup compact={isCollapsed} />
        </button>
        {mobile && (
          <button onClick={onClose} className="rounded-lg p-2 text-white/60 hover:bg-white/10 hover:text-white" aria-label="Fechar menu">
            <X className="size-5" />
          </button>
        )}
      </div>

      <nav className="no-scrollbar relative flex-1 overflow-y-auto px-3 py-5" aria-label="Navegação principal">
        {NAV_SECTIONS.map((section) => (
          <div key={section.label} className="mb-5">
            {!isCollapsed ? (
              <p className="mb-2 px-3 text-[10px] font-bold tracking-[0.2em] text-white/35 uppercase">{section.label}</p>
            ) : (
              <div className="mx-auto mb-2 h-px w-8 bg-white/10" />
            )}
            <ul className="space-y-1">
              {section.items.map((id) => {
                const item = NAV_ITEMS[id];
                const Icon = item.icon;
                const active = current === id;
                return (
                  <li key={id}>
                    <button
                      onClick={() => onNavigate(id)}
                      onMouseEnter={() => onPrefetch?.(id)}
                      onFocus={() => onPrefetch?.(id)}
                      title={isCollapsed ? item.label : undefined}
                      aria-current={active ? 'page' : undefined}
                      className={cn(
                        'group relative flex w-full items-center gap-3 rounded-xl text-left text-sm font-medium transition-all',
                        isCollapsed ? 'h-11 justify-center' : 'h-11 px-3',
                        active ? 'bg-white/[0.09] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]' : 'text-white/60 hover:bg-white/[0.05] hover:text-white',
                      )}
                    >
                      <span className={cn('absolute top-2 bottom-2 left-0 w-[3px] rounded-r-full transition-all', active ? 'bg-brand-500 shadow-[0_0_14px_rgba(220,63,68,0.75)]' : 'bg-transparent')} />
                      <Icon className={cn('size-[18px] shrink-0 transition', active ? 'text-brand-400' : 'text-white/50 group-hover:text-white/80')} />
                      {!isCollapsed && <span className="truncate">{item.label}</span>}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}

        <div className="mb-2">
          {!isCollapsed ? (
            <p className="mb-2 px-3 text-[10px] font-bold tracking-[0.2em] text-white/35 uppercase">Links úteis</p>
          ) : (
            <div className="mx-auto mb-2 h-px w-8 bg-white/10" />
          )}
          <ul className="space-y-0.5">
            {EXTERNAL_LINKS.map((link) => {
              const Icon = link.icon;
              return (
                <li key={link.href}>
                  <a
                    href={link.href}
                    target="_blank"
                    rel="noreferrer"
                    title={isCollapsed ? link.label : undefined}
                    className={cn('group flex items-center gap-3 rounded-xl text-[13px] text-white/45 transition hover:bg-white/[0.05] hover:text-white/85', isCollapsed ? 'h-10 justify-center' : 'h-9 px-3')}
                  >
                    <Icon className="size-4 shrink-0 text-white/35 transition group-hover:text-brand-400" />
                    {!isCollapsed && (
                      <>
                        <span className="truncate">{link.label}</span>
                        <ExternalLink className="ml-auto size-3 shrink-0 opacity-0 transition group-hover:opacity-60" />
                      </>
                    )}
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
      </nav>

      <div className="relative border-t border-white/[0.06] p-3">
        <div className={cn('flex items-center gap-3 rounded-xl bg-white/[0.04] p-2.5', isCollapsed && 'justify-center')}>
          <Avatar nick={user.nickname} size={38} className="border-white/10 bg-white/10" />
          {!isCollapsed && (
            <div className="min-w-0 flex-1">
              <p className="truncate font-display text-sm font-semibold tracking-wide uppercase">{user.nickname}</p>
              <p className="truncate text-[10px] font-bold tracking-widest text-brand-400 uppercase">Treinador(a)</p>
            </div>
          )}
        </div>
        {!mobile && onToggleCollapsed && (
          <button
            onClick={onToggleCollapsed}
            className={cn('mt-2 flex h-9 w-full items-center gap-2 rounded-lg text-xs font-medium text-white/40 transition hover:bg-white/[0.05] hover:text-white/80', isCollapsed ? 'justify-center' : 'px-3')}
            aria-label={isCollapsed ? 'Expandir menu' : 'Recolher menu'}
          >
            {isCollapsed ? <PanelLeftOpen className="size-4" /> : <PanelLeftClose className="size-4" />}
            {!isCollapsed && 'Recolher menu'}
          </button>
        )}
        {!isCollapsed && (
          <p className="mt-2 px-1 text-[10px] leading-relaxed text-white/30">
            Desenvolvido por <span className="font-semibold text-white/55">{APP.author}</span> · v{APP.version}
            <br />
            Idealizado por {APP.idealizers}
          </p>
        )}
      </div>
    </aside>
  );
}
