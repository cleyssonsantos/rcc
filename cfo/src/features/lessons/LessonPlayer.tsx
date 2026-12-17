import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, CircleCheck, EyeOff, FileSignature, ListTree, RefreshCw, TriangleAlert, X } from 'lucide-react';
import { LOGO_URL, type LessonDef } from '../../config';
import type { ViewProps } from '../../views';
import { useCachedQuery } from '../../services/cache';
import { fetchLessonBlocks } from '../../services/sheets';
import { useStoredState } from '../../hooks/useTheme';
import { cn } from '../../lib/cn';
import { Button } from '../../components/ui/Button';
import { EmptyState, Skeleton } from '../../components/ui/primitives';
import { useReportDraft } from '../report/draft';
import { collectTitles, ContentRenderer, type RendererState } from './ContentRenderer';
import type { Zoom } from './zoom';
import { ZoomControl } from './ZoomControl';

/** Versão de demonstração: roteiro embaralhado e desfocado (conteúdo sigiloso). */
const DEMO = import.meta.env.MODE === 'demo';

export function LessonPlayer({ lesson, user, navigate }: { lesson: LessonDef } & ViewProps) {
  const [startedAt] = useState(() => new Date());
  const { data: blocks, error, loading, refresh } = useCachedQuery(`lesson:${lesson.gid}`, ({ force }) => fetchLessonBlocks(lesson.gid, { force }));
  const [zoom, setZoom] = useStoredState<Zoom>('cfo_text_zoom', 0);
  const [state, setState] = useState<RendererState>({ done: 0, total: 0, clicked: new Set() });
  const { prefillFromLesson } = useReportDraft();

  // Aviso de pulo de linha: some sozinho em 5s; depois de fechado, fica 5s sem reaparecer.
  const [warning, setWarning] = useState(false);
  const cooldown = useRef(false);
  const hideTimer = useRef<number | undefined>(undefined);
  const triggerWarning = useCallback(() => {
    if (cooldown.current) return;
    setWarning(true);
    window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => setWarning(false), 5000);
  }, []);
  const dismissWarning = () => {
    setWarning(false);
    cooldown.current = true;
    window.setTimeout(() => (cooldown.current = false), 5000);
  };
  useEffect(() => () => window.clearTimeout(hideTimer.current), []);

  const titles = useMemo(() => (blocks ? collectTitles(blocks) : []), [blocks]);
  const percent = state.total ? Math.round((state.done / state.total) * 100) : 0;

  const goToPost = () => {
    prefillFromLesson(lesson.id, lesson.name, startedAt);
    navigate('reports');
  };

  const jumpTo = (id: string) => {
    window.dispatchEvent(new CustomEvent('cfo:reveal', { detail: `blk-${id}` }));
    window.setTimeout(() => document.getElementById(`blk-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
  };

  return (
    <div className="animate-fade-up">
      {warning && (
        <div className="fixed top-20 right-4 z-[9999] flex max-w-sm animate-toast-in items-center gap-3 rounded-2xl border border-red-900 bg-red-800 px-4 py-3.5 text-white shadow-lift" role="alert">
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-white/10">
            <TriangleAlert className="size-5 text-gold-400" />
          </span>
          <div>
            <p className="text-[11px] font-bold tracking-wider text-gold-400 uppercase">Atenção</p>
            <p className="text-sm font-semibold">Pulo de linhas detectado!</p>
          </div>
          <button onClick={dismissWarning} className="ml-auto rounded-lg p-1 hover:bg-white/10" aria-label="Fechar aviso">
            <X className="size-4" />
          </button>
        </div>
      )}

      {/* Barra fixa da aula */}
      <div className="sticky top-16 z-30 -mx-4 mb-6 border-b border-line bg-app/85 px-4 py-3 backdrop-blur-xl md:-mx-8 md:px-8">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate('classes')} className="grid size-10 shrink-0 place-items-center rounded-xl border border-line bg-card text-ink-2 shadow-sm transition hover:border-brand-500 hover:text-brand-700" aria-label="Voltar para as aulas">
            <ArrowLeft className="size-5" />
          </button>
          <img src={lesson.icon} alt="" className="hidden size-10 shrink-0 object-contain sm:block" />
          <div className="min-w-0 flex-1">
            <h1 className="truncate font-display text-base font-semibold tracking-wide text-ink uppercase md:text-xl">{lesson.name}</h1>
            <div className="mt-1 flex items-center gap-2">
              <div className="h-1.5 w-full max-w-[220px] overflow-hidden rounded-full bg-line">
                <div className="h-full rounded-full bg-gradient-to-r from-brand-600 to-gold-400 transition-all duration-500" style={{ width: `${percent}%` }} />
              </div>
              <span className="shrink-0 text-[11px] font-semibold text-ink-3 tabular-nums">
                {state.done}/{state.total} linhas
              </span>
            </div>
          </div>
          <ZoomControl zoom={zoom} onChange={setZoom} className="hidden md:flex" />
          <div className="hidden flex-col items-end border-l border-line pl-4 xl:flex">
            <span className="text-[10px] font-bold tracking-widest text-ink-3 uppercase">Professor(a)</span>
            <span className="font-display text-sm font-semibold tracking-wide text-ink uppercase">{user.nickname}</span>
          </div>
          <Button onClick={goToPost} icon={<FileSignature className="size-4" />} className="h-10">
            Postar
          </Button>
        </div>
      </div>

      <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_260px]">
        <div className="relative min-h-[60vh]">
          <img src={LOGO_URL} alt="" className="pointer-events-none fixed top-1/2 left-1/2 w-[480px] max-w-[70vw] -translate-x-1/2 -translate-y-1/2 opacity-[0.035] grayscale lg:ml-[136px]" />
          {loading ? (
            <div className="space-y-3">
              <Skeleton className="h-10 w-2/3" />
              {Array.from({ length: 8 }, (_, i) => (
                <Skeleton key={i} className="h-7" />
              ))}
              <p className="pt-4 text-center text-xs font-semibold tracking-widest text-ink-3 uppercase">Carregando roteiro…</p>
            </div>
          ) : error || !blocks ? (
            <EmptyState
              icon={<TriangleAlert className="size-6" />}
              title="Erro ao carregar o roteiro"
              description="Não foi possível buscar a planilha desta aula. Verifique a conexão e tente de novo."
              action={
                <Button variant="secondary" icon={<RefreshCw className="size-4" />} onClick={() => refresh()}>
                  Tentar novamente
                </Button>
              }
            />
          ) : (
            <div className={cn('relative z-10 mx-auto max-w-4xl', DEMO && 'demo-mask')}>
              {DEMO && (
                <div className="mb-6 flex items-start gap-3 rounded-2xl border border-gold-400/50 bg-gold-400/10 px-4 py-3">
                  <EyeOff className="mt-0.5 size-5 shrink-0 text-gold-600 dark:text-gold-300" />
                  <p className="text-sm text-ink-2">
                    <strong className="text-ink">Demonstração:</strong> o texto do roteiro é sigiloso e fica oculto. O resto funciona como na central de verdade: clicar
                    copia a linha, a barra mostra o progresso, pular linhas dispara o aviso e as ramificações e MPs funcionam.
                  </p>
                </div>
              )}
              <ContentRenderer blocks={blocks} username={user.nickname} zoom={zoom} lessonId={lesson.id} onSkipWarning={triggerWarning} onStateChange={setState} />
              {state.total > 0 && (
                <div className="mt-12 flex flex-col items-center gap-3 rounded-3xl border border-line bg-card p-6 text-center shadow-card">
                  <CircleCheck className={cn('size-8', state.done === state.total ? 'text-emerald-500' : 'text-ink-3')} />
                  <p className="font-display text-lg font-semibold tracking-wide text-ink uppercase">{state.done === state.total ? 'Roteiro concluído' : 'Terminou a aula?'}</p>
                  <p className="max-w-md text-sm text-ink-3">Poste o resultado: a disciplina e o horário de início ({startedAt.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}) já vão preenchidos.</p>
                  <Button onClick={goToPost} icon={<FileSignature className="size-4" />}>
                    Postar resultado
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>

        {titles.length > 0 && (
          <aside className="hidden xl:block">
            <div className="sticky top-40 rounded-2xl border border-line bg-card p-4 shadow-card">
              <p className="mb-3 flex items-center gap-2 text-[11px] font-bold tracking-[0.16em] text-ink-3 uppercase">
                <ListTree className="size-4" /> Sumário
              </p>
              <ul className="no-scrollbar max-h-[60vh] space-y-0.5 overflow-y-auto">
                {titles.map((t) => {
                  const done = state.clicked.has(t.id);
                  return (
                    <li key={t.id}>
                      <button onClick={() => jumpTo(t.id)} className={cn('flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs font-medium transition hover:bg-sunken', done ? 'text-ink-3' : 'text-ink-2')}>
                        <span className={cn('size-1.5 shrink-0 rounded-full', done ? 'bg-gold-400' : 'bg-line-strong')} />
                        <span className={cn('truncate', DEMO && 'demo-blur')}>{t.text}</span>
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
