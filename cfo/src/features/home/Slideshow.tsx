import { useEffect, useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useCachedQuery } from '../../services/cache';
import { fetchSlides } from '../../services/sheets';
import { LOGO_URL } from '../../config';
import { cn } from '../../lib/cn';

export function Slideshow({ children }: { children?: ReactNode }) {
  const { data: slides = [], loading } = useCachedQuery('slides', fetchSlides, { ttl: 10 * 60_000 });
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (slides.length < 2 || paused) return;
    const timer = window.setInterval(() => setCurrent((c) => (c + 1) % slides.length), 6000);
    return () => window.clearInterval(timer);
  }, [slides.length, paused]);

  const go = (delta: number) => setCurrent((c) => (c + delta + slides.length) % slides.length);

  return (
    <div
      className="group relative isolate flex min-h-[260px] flex-col justify-end overflow-hidden rounded-3xl bg-olive-900 shadow-lift sm:min-h-[300px] md:min-h-[360px]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {loading && <div className="skeleton absolute inset-0 opacity-20" />}
      {!loading && slides.length === 0 && (
        <div className="military-grid absolute inset-0 grid place-items-center">
          <img src={LOGO_URL} alt="" className="h-40 opacity-10 grayscale" />
        </div>
      )}
      {slides.map((url, i) => (
        <img
          key={url + i}
          src={url}
          alt=""
          loading={i === 0 ? 'eager' : 'lazy'}
          className={cn('absolute inset-0 size-full object-cover transition-opacity duration-700', i === current ? 'opacity-100' : 'opacity-0')}
        />
      ))}
      <div className="absolute inset-0 bg-gradient-to-t from-olive-950/95 via-olive-950/65 to-olive-950/25" />
      <div className="absolute inset-0 bg-gradient-to-r from-olive-950/90 via-olive-950/50 to-transparent" />

      {/* o texto fica no fluxo normal: em telas pequenas o cartão cresce em vez de cortar */}
      {children && <div className="relative p-6 pt-14 md:p-8">{children}</div>}

      {slides.length > 1 && (
        <>
          <div className="absolute top-5 right-5 flex gap-1.5">
            {slides.map((_, i) => (
              <button
                key={i}
                onClick={() => setCurrent(i)}
                aria-label={`Imagem ${i + 1}`}
                className={cn('h-1.5 rounded-full transition-all', i === current ? 'w-7 bg-gold-400' : 'w-1.5 bg-white/40 hover:bg-white/70')}
              />
            ))}
          </div>
          <button onClick={() => go(-1)} aria-label="Imagem anterior" className="absolute top-1/2 left-3 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-black/30 text-white opacity-0 backdrop-blur transition group-hover:opacity-100 hover:bg-black/50">
            <ChevronLeft className="size-5" />
          </button>
          <button onClick={() => go(1)} aria-label="Próxima imagem" className="absolute top-1/2 right-3 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-black/30 text-white opacity-0 backdrop-blur transition group-hover:opacity-100 hover:bg-black/50">
            <ChevronRight className="size-5" />
          </button>
        </>
      )}
    </div>
  );
}
