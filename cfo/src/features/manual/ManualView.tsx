import { useMemo } from 'react';
import { BookOpen, ListTree, RefreshCw, ShieldCheck, TriangleAlert } from 'lucide-react';
import { ART, LOGO_URL } from '../../config';
import type { ViewProps } from '../../views';
import { useCachedQuery } from '../../services/cache';
import { fetchManualBlocks } from '../../services/sheets';
import { useStoredState } from '../../hooks/useTheme';
import { cn } from '../../lib/cn';
import { Button } from '../../components/ui/Button';
import { EmptyState, Skeleton } from '../../components/ui/primitives';
import { collectTitles, ContentRenderer } from '../lessons/ContentRenderer';
import type { Zoom } from '../lessons/zoom';
import { ZoomControl } from '../lessons/ZoomControl';

export default function ManualView({ user }: ViewProps) {
  const { data: blocks, error, loading, refresh } = useCachedQuery('manual', fetchManualBlocks);
  const [zoom, setZoom] = useStoredState<Zoom>('cfo_text_zoom', 0);
  const titles = useMemo(() => (blocks ? collectTitles(blocks, ['mt', 'mst']) : []), [blocks]);
  const tagOf = useMemo(() => {
    const map = new Map<string, string>();
    const walk = (list: typeof blocks) => list?.forEach((b) => (b.type === 'leaf' ? map.set(b.id, b.tag) : walk(b.children)));
    walk(blocks);
    return map;
  }, [blocks]);

  const jumpTo = (id: string) => {
    window.dispatchEvent(new CustomEvent('cfo:reveal', { detail: `blk-${id}` }));
    window.setTimeout(() => document.getElementById(`blk-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
  };

  return (
    <div className="animate-fade-up">
      {/* Capa */}
      <section className="military-grid relative overflow-hidden rounded-3xl border border-white/5 bg-olive-950 shadow-lift">
        <div className="absolute inset-0 bg-gradient-to-br from-brand-700/30 via-olive-950/90 to-olive-950" />
        <div className="pointer-events-none absolute -top-40 -right-20 size-[460px] rounded-full bg-brand-600/15 blur-[90px]" />
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-gold-400/70 to-transparent" />
        <BookOpen className="pointer-events-none absolute top-1/2 -right-10 size-80 -translate-y-1/2 -rotate-12 text-white/[0.025]" />
        <div className="relative flex flex-col items-center gap-8 px-6 py-10 text-center md:flex-row md:items-center md:px-14 md:py-14 md:text-left">
          <div className="group relative shrink-0">
            <div className="absolute inset-0 rounded-full bg-brand-500 opacity-25 blur-2xl transition-opacity duration-700 group-hover:opacity-40" />
            <div className="relative grid size-28 place-items-center overflow-hidden rounded-3xl border border-white/10 bg-black/40 backdrop-blur-xl md:size-36">
              <img src={ART.professor} alt="" className="size-16 object-contain drop-shadow-2xl transition duration-700 group-hover:scale-110 md:size-20" />
              <div className="pointer-events-none absolute inset-x-0 top-0 h-0.5 animate-scan bg-gold-400/70 opacity-0 shadow-[0_0_12px_#fbbf24] transition-opacity group-hover:opacity-100" />
            </div>
          </div>
          <div className="flex-1">
            <div className="mb-4 flex items-center justify-center gap-3 md:justify-start">
              <span className="inline-flex items-center gap-1.5 rounded-md border border-gold-400/30 bg-gold-400/10 px-3 py-1 text-[10px] font-bold tracking-[0.2em] text-gold-300 uppercase">
                <ShieldCheck className="size-3.5" /> CFO
              </span>
              <span className="h-4 w-px bg-white/20" />
              <span className="text-[10px] font-semibold tracking-[0.22em] text-white/40 uppercase">Documento oficial</span>
            </div>
            <h1 className="font-display text-4xl leading-none font-semibold tracking-wide text-white uppercase md:text-6xl">Manual do Professor</h1>
            <p className="mx-auto mt-4 max-w-3xl text-sm leading-relaxed text-white/65 md:mx-0 md:text-base">
              Manual destinado aos <strong className="font-semibold text-white">professores</strong> do Centro de Formação de Oficiais, reunindo as normas e diretrizes necessárias para a correta aplicação das disciplinas.
            </p>
          </div>
        </div>
      </section>

      <div className="mt-6 grid gap-8 xl:grid-cols-[minmax(0,1fr)_260px]">
        <div className="relative overflow-hidden rounded-3xl border border-line bg-card px-4 py-8 shadow-card md:px-14 md:py-12">
          <img src={LOGO_URL} alt="" className="pointer-events-none absolute top-1/2 left-1/2 w-[640px] max-w-[90%] -translate-x-1/2 -translate-y-1/2 opacity-[0.025] grayscale" />
          <div className="relative mb-2 flex justify-end">
            <ZoomControl zoom={zoom} onChange={setZoom} />
          </div>
          {loading ? (
            <div className="relative space-y-3">
              <Skeleton className="h-12 w-1/2" />
              {Array.from({ length: 10 }, (_, i) => (
                <Skeleton key={i} className={cn('h-5', i % 3 === 2 ? 'w-2/3' : 'w-full')} />
              ))}
            </div>
          ) : error || !blocks ? (
            <EmptyState
              icon={<TriangleAlert className="size-6" />}
              title="Erro ao carregar o manual"
              description="A planilha do manual não respondeu."
              action={
                <Button variant="secondary" icon={<RefreshCw className="size-4" />} onClick={() => refresh()}>
                  Tentar novamente
                </Button>
              }
            />
          ) : (
            <div className="relative mx-auto max-w-[1000px]">
              <ContentRenderer blocks={blocks} username={user.nickname} zoom={zoom} />
            </div>
          )}
        </div>

        {titles.length > 0 && (
          <aside className="hidden xl:block">
            <div className="sticky top-24 rounded-2xl border border-line bg-card p-4 shadow-card">
              <p className="mb-3 flex items-center gap-2 text-[11px] font-bold tracking-[0.16em] text-ink-3 uppercase">
                <ListTree className="size-4" /> Neste manual
              </p>
              <ul className="no-scrollbar max-h-[70vh] space-y-0.5 overflow-y-auto">
                {titles.map((t) => {
                  const sub = tagOf.get(t.id) === 'mst';
                  return (
                    <li key={t.id}>
                      <button onClick={() => jumpTo(t.id)} className={cn('w-full truncate rounded-lg px-2 py-1.5 text-left transition hover:bg-sunken hover:text-ink', sub ? 'pl-5 text-xs text-ink-3' : 'text-xs font-semibold text-ink-2')}>
                        {t.text}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
