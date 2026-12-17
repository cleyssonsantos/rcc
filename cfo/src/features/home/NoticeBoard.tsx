import { Megaphone } from 'lucide-react';
import { useCachedQuery } from '../../services/cache';
import { fetchNotice } from '../../services/sheets';
import { LOGO_URL } from '../../config';
import { Skeleton } from '../../components/ui/primitives';

export function NoticeBoard() {
  const { data, error, loading } = useCachedQuery('notice', fetchNotice);
  const notice = error ? { title: 'Erro de conexão', message: 'Não foi possível carregar os avisos.' } : data;

  return (
    <div className="military-grid relative flex h-full min-h-[260px] flex-col overflow-hidden rounded-3xl border border-olive-700 bg-olive-850 p-6 text-white shadow-lift md:p-7">
      <img src={LOGO_URL} alt="" className="pointer-events-none absolute -right-6 -bottom-8 h-48 opacity-[0.07] grayscale" />
      <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-gold-400 via-gold-300 to-transparent" />
      <div className="relative mb-5 flex items-center gap-2.5">
        <div className="grid size-9 place-items-center rounded-xl bg-gold-400/15 text-gold-400">
          <Megaphone className="size-[18px]" />
        </div>
        <span className="text-[11px] font-bold tracking-[0.2em] text-gold-400 uppercase">Quadro de Avisos</span>
      </div>
      <div className="relative flex-1">
        {loading ? (
          <div className="space-y-3">
            <Skeleton className="h-6 w-3/4 opacity-20" />
            <Skeleton className="h-4 w-full opacity-20" />
            <Skeleton className="h-4 w-5/6 opacity-20" />
          </div>
        ) : (
          <>
            <h3 className="font-display text-xl font-semibold tracking-wide uppercase">{notice?.title}</h3>
            {notice?.message && <p className="mt-2 text-sm leading-relaxed whitespace-pre-wrap text-white/70">{notice.message}</p>}
          </>
        )}
      </div>
    </div>
  );
}
