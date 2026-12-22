import { LogIn, RefreshCw, ScanFace, ShieldAlert, WifiOff } from 'lucide-react';
import { APP } from '../../config';
import { BrandLockup } from '../../components/BrandLockup';
import { cn } from '../../lib/cn';

type GateStatus = 'loading' | 'guest' | 'error';

const COPY: Record<GateStatus, { title: string; detail: string }> = {
  loading: { title: 'Ouvidoria', detail: 'Conectando com a sua sessão do fórum' },
  guest: { title: 'Entre no fórum', detail: 'A ouvidoria posta com a sua conta' },
  error: { title: 'Sem conexão', detail: 'Não foi possível falar com o fórum' },
};

/** Carregando / visitante / erro de rede, antes de mostrar o formulário. */
export function Gate({ status, onRetry }: { status: GateStatus; onRetry: () => void }) {
  const copy = COPY[status];
  const loginHref = `/login?redirect=${encodeURIComponent(location.pathname + location.search)}`;
  return (
    <div className="military-grid relative flex min-h-screen items-center justify-center overflow-hidden bg-carbon-950 p-6 text-white">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_50%_at_50%_40%,rgba(46,92,24,0.35),transparent_70%)]" />
      <div className="pointer-events-none absolute -top-40 -right-40 size-[520px] rounded-full bg-gold-400/5 blur-3xl" />

      <div className="relative w-full max-w-md animate-fade-up">
        <div className="mb-8 flex justify-center">
          <BrandLockup />
        </div>
        <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-carbon-900/80 p-8 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.7)] backdrop-blur-xl">
          {status === 'loading' && (
            <div className="pointer-events-none absolute inset-x-0 h-px animate-scan bg-gradient-to-r from-transparent via-brand-400 to-transparent shadow-[0_0_14px_#e96f73]" />
          )}
          <div className="flex flex-col items-center text-center">
            <div
              className={cn(
                'relative mb-6 grid size-20 place-items-center rounded-full border-2',
                status === 'loading' && 'border-gold-400/40 text-gold-400',
                status === 'guest' && 'border-brand-400/50 bg-brand-500/10 text-brand-300',
                status === 'error' && 'border-red-500/40 bg-red-500/10 text-red-400',
              )}
            >
              {status === 'loading' && (
                <>
                  <span className="absolute inset-[-2px] animate-spin rounded-full border-2 border-transparent border-t-gold-400" />
                  <ScanFace className="size-9" />
                </>
              )}
              {status === 'guest' && <ShieldAlert className="size-9" />}
              {status === 'error' && <WifiOff className="size-9" />}
            </div>
            <h1 className="font-display text-2xl font-semibold tracking-[0.12em] uppercase">{copy.title}</h1>
            <p className="mt-2 text-[11px] font-semibold tracking-[0.2em] text-brand-300/80 uppercase">{copy.detail}</p>

            {status === 'guest' && (
              <>
                <p className="mt-6 text-sm leading-relaxed text-white/70">
                  Para enviar uma correção, sugestão ou projeto à Companhia dos Treinadores você precisa estar conectado ao fórum. A proposta é enviada com o seu nick.
                </p>
                <a href={loginHref} className="mt-6 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gold-400 text-sm font-semibold text-carbon-950 transition hover:bg-gold-300">
                  <LogIn className="size-4" /> Entrar no fórum
                </a>
              </>
            )}
            {status === 'error' && (
              <button
                onClick={onRetry}
                className="mt-6 flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 text-sm font-semibold transition hover:bg-white/10"
              >
                <RefreshCw className="size-4" /> Tentar de novo
              </button>
            )}
          </div>
        </div>
        <p className="mt-6 text-center text-[11px] text-white/30">
          {APP.org} · {APP.credits}
        </p>
      </div>
    </div>
  );
}
