import { ExternalLink, LoaderCircle, Moon, Radio, Sun } from 'lucide-react';
import { LOGO_URL, TOPIC } from '../../config';
import { BrandLockup } from '../../components/BrandLockup';
import { Avatar } from '../../components/ui/primitives';
import type { OrderState } from '../../hooks/useOrder';
import { cn } from '../../lib/cn';

const pad = (n: number | null) => (n === null ? '——' : String(n).padStart(3, '0'));

export function Hero({
  nick,
  order,
  yourOrder,
  manual,
  theme,
  onToggleTheme,
}: {
  nick: string;
  order: OrderState;
  yourOrder: number | null;
  manual: boolean;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}) {
  const latest = order.status === 'ok' ? order.info.latest : null;
  return (
    <header className="relative overflow-hidden bg-olive-900 text-white">
      <div className="military-grid pointer-events-none absolute inset-0" />
      <div className="pointer-events-none absolute -top-32 -right-24 size-[520px] rounded-full bg-gold-400/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 -left-24 size-[480px] rounded-full bg-brand-600/25 blur-3xl" />
      <img
        src={LOGO_URL}
        alt=""
        aria-hidden
        className="pointer-events-none absolute top-1/2 right-[-60px] hidden h-[380px] -translate-y-1/2 opacity-[0.07] grayscale [image-rendering:pixelated] md:block"
      />

      <div className="relative mx-auto max-w-7xl px-4 pt-5 pb-24 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <BrandLockup />
          <div className="flex items-center gap-2">
            {__DEMO__ && <span className="rounded-full bg-gold-400 px-2.5 py-1 text-[10px] font-bold tracking-[0.14em] text-olive-950 uppercase">Demonstração</span>}
            <a
              href={TOPIC.url}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden h-9 items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 text-xs font-semibold text-white/80 transition hover:bg-white/10 hover:text-white sm:inline-flex"
            >
              Ver tópico <ExternalLink className="size-3.5" />
            </a>
            <button
              onClick={onToggleTheme}
              className="grid size-9 place-items-center rounded-xl border border-white/10 bg-white/5 text-white/80 transition hover:bg-white/10 hover:text-white"
              aria-label={theme === 'dark' ? 'Usar tema claro' : 'Usar tema escuro'}
              title={theme === 'dark' ? 'Tema claro' : 'Tema escuro'}
            >
              {theme === 'dark' ? <Sun className="size-4" /> : <Moon className="size-4" />}
            </button>
            <div className="flex h-9 items-center gap-2 rounded-xl border border-white/10 bg-white/5 pr-3 pl-1">
              <Avatar nick={nick} size={28} className="rounded-lg border-white/10 bg-white/10" />
              <span className="max-w-[140px] truncate text-xs font-semibold">{nick}</span>
            </div>
          </div>
        </div>

        <div className="mt-12 grid items-end gap-8 md:mt-16 md:grid-cols-[1fr_auto]">
          <div className="animate-fade-up">
            <p className="flex items-center gap-2 text-[11px] font-bold tracking-[0.28em] text-gold-400 uppercase">
              <span className="h-px w-8 bg-gold-400/70" /> Canal oficial de propostas
            </p>
            <h1 className="mt-3 font-display text-5xl leading-none font-bold tracking-[0.06em] uppercase sm:text-6xl lg:text-7xl">
              Ouvidoria
              <span className="ml-3 align-middle font-serif text-2xl font-bold tracking-normal text-gold-400 normal-case italic sm:text-3xl">do CFO</span>
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-white/65 sm:text-base">
              Encontrou um erro, tem uma ideia ou um projeto para o Centro de Formação de Oficiais? Monte sua proposta com prévia ao vivo e envie direto para o tópico da
              liderança.
            </p>
          </div>

          <div className="relative w-full animate-fade-up overflow-hidden rounded-2xl border border-white/10 bg-white/[0.04] p-4 backdrop-blur-md md:w-[300px] [animation-delay:80ms]">
            <div className="pointer-events-none absolute inset-x-0 h-px animate-scan bg-gradient-to-r from-transparent via-gold-400/70 to-transparent" />
            <div className="flex items-center justify-between text-[10px] font-bold tracking-[0.2em] text-white/50 uppercase">
              <span className="flex items-center gap-1.5">
                <Radio className="size-3.5 text-gold-400" /> Registro de ordem
              </span>
              {order.status === 'loading' ? (
                <LoaderCircle className="size-3.5 animate-spin text-gold-400" />
              ) : (
                <span className={cn('size-2 rounded-full', order.status === 'ok' ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]' : 'bg-amber-400')} />
              )}
            </div>
            <div className="mt-3 grid grid-cols-2 divide-x divide-white/10">
              <div className="pr-3">
                <p className="text-[10px] font-semibold tracking-[0.14em] text-white/45 uppercase">Último</p>
                <p className="font-display text-3xl font-semibold text-white/80 tabular-nums">{order.status === 'loading' ? '···' : pad(latest)}</p>
              </div>
              <div className="pl-4">
                <p className="text-[10px] font-semibold tracking-[0.14em] text-gold-400/80 uppercase">Seu número</p>
                <p className="font-display text-3xl font-bold text-gold-400 tabular-nums drop-shadow-[0_0_12px_rgba(251,191,36,0.35)]">
                  {order.status === 'loading' && !manual ? '···' : pad(yourOrder)}
                </p>
              </div>
            </div>
            <p className="mt-3 text-[11px] text-white/45">
              {__DEMO__
                ? 'Simulado na demonstração.'
                : manual
                  ? 'Número definido por você.'
                  : order.status === 'ok'
                    ? 'Lido do tópico agora há pouco.'
                    : order.status === 'loading'
                      ? 'Lendo o tópico da ouvidoria…'
                      : 'Não foi possível ler: informe à mão.'}
            </p>
          </div>
        </div>
      </div>
    </header>
  );
}
