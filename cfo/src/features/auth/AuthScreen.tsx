import { Fingerprint, RefreshCw, ScanFace, ShieldAlert, ShieldCheck, TriangleAlert } from 'lucide-react';
import type { AuthStatus } from '../../hooks/useAuth';
import { APP } from '../../config';
import { cn } from '../../lib/cn';
import { BrandLockup } from '../../components/BrandLockup';

const COPY: Record<AuthStatus, { title: string; detail: string }> = {
  identifying: { title: 'Identificando professor', detail: 'Conectando com a sua sessão do fórum' },
  verifying: { title: 'Verificando autorização', detail: 'Consultando a lista de professores do CFO' },
  success: { title: 'Acesso autorizado', detail: 'Preparando a sua central' },
  denied_nologin: { title: 'Acesso negado', detail: 'Falha na identificação' },
  denied_permission: { title: 'Acesso negado', detail: 'Sem credenciais de acesso suficientes' },
  session_ended: { title: 'Sessão encerrada', detail: 'Sua sessão do fórum mudou' },
};

const REASON: Partial<Record<AuthStatus, string>> = {
  denied_nologin: 'Não foi possível identificar o usuário logado. Certifique-se de estar conectado ao fórum antes de acessar.',
  denied_permission: 'O usuário identificado não possui as permissões necessárias para acessar este painel restrito.',
  session_ended: 'Você saiu do fórum ou entrou com outra conta. Recarregue a página para entrar novamente.',
};

export function AuthScreen({ status }: { status: AuthStatus }) {
  const denied = status === 'denied_nologin' || status === 'denied_permission' || status === 'session_ended';
  const copy = COPY[status];

  return (
    <div className="military-grid relative flex min-h-screen items-center justify-center overflow-hidden bg-olive-950 p-6 text-white">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_50%_at_50%_40%,rgba(46,92,24,0.35),transparent_70%)]" />
      <div className="pointer-events-none absolute -top-40 -right-40 size-[520px] rounded-full bg-gold-400/5 blur-3xl" />

      <div className="relative w-full max-w-md animate-fade-up">
        <div className="mb-8 flex justify-center">
          <BrandLockup />
        </div>

        <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-olive-900/80 p-8 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.7)] backdrop-blur-xl">
          {!denied && <div className="pointer-events-none absolute inset-x-0 h-px animate-scan bg-gradient-to-r from-transparent via-brand-400 to-transparent shadow-[0_0_14px_#62973d]" />}

          <div className="flex flex-col items-center text-center">
            <div
              className={cn(
                'relative mb-6 grid size-20 place-items-center rounded-full border-2',
                status === 'identifying' && 'border-brand-500/40 text-brand-400',
                status === 'verifying' && 'border-gold-400/40 text-gold-400',
                status === 'success' && 'border-emerald-400/50 bg-emerald-400/10 text-emerald-400',
                denied && 'border-red-500/40 bg-red-500/10 text-red-400',
              )}
            >
              {status === 'identifying' && (
                <>
                  <span className="absolute inset-0 animate-ping rounded-full border border-brand-500/30" />
                  <ScanFace className="size-9 animate-pulse" />
                </>
              )}
              {status === 'verifying' && (
                <>
                  <span className="absolute inset-[-2px] animate-spin rounded-full border-2 border-transparent border-t-gold-400" />
                  <Fingerprint className="size-9" />
                </>
              )}
              {status === 'success' && <ShieldCheck className="size-10" />}
              {denied && <ShieldAlert className="size-10" />}
            </div>

            <h1 className="font-display text-2xl font-semibold tracking-[0.12em] uppercase">{copy.title}</h1>
            <p className="mt-2 text-[11px] font-semibold tracking-[0.2em] text-brand-300/80 uppercase">{copy.detail}</p>

            {denied && (
              <div className="mt-6 w-full rounded-2xl border border-red-500/25 bg-red-950/30 p-4 text-left">
                <div className="mb-1.5 flex items-center gap-2 text-xs font-bold tracking-wider text-red-300 uppercase">
                  <TriangleAlert className="size-4" /> Motivo do bloqueio
                </div>
                <p className="text-sm leading-relaxed text-red-100/80">{REASON[status]}</p>
                {status === 'session_ended' ? (
                  <button
                    onClick={() => window.location.reload()}
                    className="mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-red-600 text-sm font-semibold text-white transition hover:bg-red-700"
                  >
                    <RefreshCw className="size-4" /> Recarregar
                  </button>
                ) : (
                  <a
                    href="/login"
                    className="mt-4 flex h-11 w-full items-center justify-center rounded-xl bg-red-600 text-sm font-semibold text-white transition hover:bg-red-700"
                  >
                    Ir para o Fórum
                  </a>
                )}
              </div>
            )}
          </div>
        </div>

        <p className="mt-6 text-center text-[11px] text-white/30">
          {APP.name} · v{APP.version} · Desenvolvido por {APP.author}
        </p>
      </div>
    </div>
  );
}
