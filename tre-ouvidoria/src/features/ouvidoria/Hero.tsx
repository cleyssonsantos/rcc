import { ExternalLink, LoaderCircle, Moon, Radio, Sun } from 'lucide-react';
import { LOGO_URL, topicUrl } from '../../config';
import { BrandLockup } from '../../components/BrandLockup';
import { Avatar } from '../../components/ui/primitives';
import type { TopicLoad } from '../../hooks/useTopic';
import { formatOrder } from '../../lib/proposal';
import { cn } from '../../lib/cn';

export function Hero({
  nick,
  topic,
  yourOrder,
  width,
  manual,
  theme,
  onToggleTheme,
}: {
  nick: string;
  topic: TopicLoad;
  yourOrder: number | null;
  width: number;
  manual: boolean;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}) {
  const latest = topic.status === 'ok' ? topic.data.latest : null;
  const show = (n: number | null) => (n === null ? '——' : formatOrder(n, Math.max(width, 2)));
  return (
    <header className="relative overflow-hidden bg-carbon-900 text-white">
      <div className="military-grid pointer-events-none absolute inset-0" />
      <div className="pointer-events-none absolute -top-40 -right-24 size-[560px] rounded-full bg-brand-600/25 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-48 -left-24 size-[480px] rounded-full bg-brand-800/30 blur-3xl" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-brand-500/60 to-transparent" />
      <img
        src={LOGO_URL}
        alt=""
        aria-hidden
        className="pointer-events-none absolute top-1/2 right-[-40px] hidden h-[400px] -translate-y-1/2 opacity-[0.07] grayscale md:block"
      />

      <div className="relative mx-auto max-w-7xl px-4 pt-5 pb-24 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <BrandLockup />
          <div className="flex items-center gap-2">
            {__DEMO__ && <span className="rounded-full bg-gold-400 px-2.5 py-1 text-[10px] font-bold tracking-[0.14em] text-carbon-950 uppercase">Demonstração</span>}
            <a
              href={topicUrl()}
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
            <p className="flex items-center gap-2 text-[11px] font-bold tracking-[0.28em] text-brand-400 uppercase">
              <span className="h-px w-8 bg-brand-500/80" /> Companhia dos Treinadores
            </p>
            <h1 className="mt-3 font-display text-5xl leading-none font-bold tracking-[0.06em] uppercase sm:text-6xl lg:text-7xl">
              Ouvidoria
              <span className="ml-3 align-middle text-xl font-semibold tracking-[0.2em] text-gold-400 sm:text-2xl">TRE</span>
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-white/65 sm:text-base">
              Correções, sugestões e projetos para o aperfeiçoamento da companhia. Monte sua proposta com prévia ao vivo, a ordem preenchida automaticamente e acompanhe os
              vereditos.
            </p>
          </div>

          <div className="relative w-full animate-fade-up overflow-hidden rounded-2xl border border-white/10 bg-white/[0.04] p-4 backdrop-blur-md md:w-[300px] [animation-delay:80ms]">
            <div className="pointer-events-none absolute inset-x-0 h-px animate-scan bg-gradient-to-r from-transparent via-brand-400/80 to-transparent" />
            <div className="flex items-center justify-between text-[10px] font-bold tracking-[0.2em] text-white/50 uppercase">
              <span className="flex items-center gap-1.5">
                <Radio className="size-3.5 text-brand-400" /> Registro de ordem
              </span>
              {topic.status === 'loading' ? (
                <LoaderCircle className="size-3.5 animate-spin text-brand-400" />
              ) : (
                <span className={cn('size-2 rounded-full', topic.status === 'ok' ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]' : 'bg-amber-400')} />
              )}
            </div>
            <div className="mt-3 grid grid-cols-2 divide-x divide-white/10">
              <div className="pr-3">
                <p className="text-[10px] font-semibold tracking-[0.14em] text-white/45 uppercase">Última</p>
                <p className="font-display text-3xl font-semibold text-white/80 tabular-nums">{topic.status === 'loading' ? '···' : show(latest)}</p>
              </div>
              <div className="pl-4">
                <p className="text-[10px] font-semibold tracking-[0.14em] text-gold-400/80 uppercase">Sua ordem</p>
                <p className="font-display text-3xl font-bold text-gold-400 tabular-nums drop-shadow-[0_0_12px_rgba(251,191,36,0.35)]">
                  {topic.status === 'loading' && !manual ? '···' : show(yourOrder)}
                </p>
              </div>
            </div>
            <p className="mt-3 text-[11px] text-white/45">
              {__DEMO__
                ? 'Simulado na demonstração.'
                : manual
                  ? 'Ordem definida por você.'
                  : topic.status === 'ok'
                    ? 'Lida do tópico agora há pouco.'
                    : topic.status === 'loading'
                      ? 'Lendo o tópico da ouvidoria…'
                      : 'Não foi possível ler: informe à mão.'}
            </p>
          </div>
        </div>
      </div>
    </header>
  );
}
