import { ArrowRight } from 'lucide-react';
import { CLASSES, findLesson, ART } from '../../config';
import type { ViewProps } from '../../views';
import { prefetch } from '../../services/cache';
import { fetchLessonBlocks } from '../../services/sheets';
import { PageHeader } from '../../components/ui/primitives';
import { LessonPlayer } from './LessonPlayer';

export default function LessonsView(props: ViewProps) {
  const lesson = findLesson(props.param);
  if (lesson) return <LessonPlayer key={lesson.id} lesson={lesson} {...props} />;

  return (
    <div className="animate-fade-up">
      <PageHeader art={ART.course} eyebrow="Módulo I" title="Aulas e Scripts" description="Escolha a disciplina para abrir o roteiro da aula." />
      <div className="grid gap-4 md:grid-cols-2">
        {CLASSES.map((cls, idx) => (
          <button
            key={cls.id}
            onClick={() => props.navigate('classes', cls.id)}
            onMouseEnter={() => prefetch(`lesson:${cls.gid}`, () => fetchLessonBlocks(cls.gid))}
            onFocus={() => prefetch(`lesson:${cls.gid}`, () => fetchLessonBlocks(cls.gid))}
            className="group relative flex items-stretch overflow-hidden rounded-3xl border border-line bg-card text-left shadow-card transition hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-lift dark:hover:border-brand-800"
          >
            <div className="military-grid relative flex w-28 shrink-0 flex-col items-center justify-center gap-2 bg-olive-900 md:w-36">
              <div className="absolute inset-0 bg-gradient-to-b from-brand-800/40 to-olive-950/60" />
              <img src={cls.icon} alt="" className="relative size-14 object-contain drop-shadow-lg transition group-hover:scale-105 md:size-16" />
              <span className="relative font-display text-xs font-semibold tracking-[0.2em] text-gold-400">0{idx + 1}</span>
            </div>
            <div className="flex flex-1 flex-col justify-center gap-1.5 p-5">
              <p className="text-[10px] font-bold tracking-[0.18em] text-ink-3 uppercase">Disciplina</p>
              <h2 className="font-display text-lg font-semibold tracking-wide text-ink uppercase transition group-hover:text-brand-700 md:text-xl dark:group-hover:text-brand-400">{cls.name}</h2>
              <p className="text-sm text-ink-3">{cls.description}</p>
              <span className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-brand-700 dark:text-brand-400">
                Abrir roteiro <ArrowRight className="size-4 transition group-hover:translate-x-1" />
              </span>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
