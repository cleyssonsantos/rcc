import { ArrowRight, BookOpenText, Clock, MapPin, Timer, Users } from 'lucide-react';
import { COURSE_IDS, COURSES, MAX_STUDENTS, findCourse } from '../../config';
import type { ViewProps } from '../../views';
import { prefetch } from '../../services/cache';
import { loadScript } from '../../content/script';
import { Card, CardHeader, PageHeader } from '../../components/ui/primitives';
import { LessonPlayer } from './LessonPlayer';

const PLACES: Record<string, string> = {
  CAS: 'Individual: Centro de Instruções ou corredores. Coletivo ou com TRE.2: salas de treinos ou Cubículo do Batalhão Auxiliar.',
  CFS: 'Somente nas Salas de Treinos 1 a 5.',
};

export default function LessonsView(props: ViewProps) {
  const course = findCourse(props.param);
  if (course) return <LessonPlayer key={course.id} course={course} {...props} />;

  const warm = (id: (typeof COURSE_IDS)[number]) => prefetch(`script:${id}`, () => loadScript(id), Infinity);

  return (
    <div className="animate-fade-up">
      <PageHeader icon={<BookOpenText />} eyebrow="Aplicação" title="Aulas e Scripts" description="Escolha o curso para abrir o roteiro. O horário de início é marcado quando você abre a aula." />

      <div className="grid gap-5 lg:grid-cols-2">
        {COURSE_IDS.map((id) => {
          const c = COURSES[id];
          return (
            <button
              key={id}
              onClick={() => props.navigate('classes', id.toLowerCase())}
              onMouseEnter={() => warm(id)}
              onFocus={() => warm(id)}
              className="group relative flex flex-col overflow-hidden rounded-3xl border border-line bg-card text-left shadow-card transition hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-lift dark:hover:border-brand-800"
            >
              <div className="military-grid relative flex items-end justify-between gap-4 overflow-hidden bg-carbon-900 px-6 pt-8 pb-5">
                <div className="absolute inset-0 bg-gradient-to-br from-brand-700/55 via-carbon-900/40 to-carbon-950/80" />
                <span className="absolute -top-6 -right-2 font-display text-[120px] leading-none font-bold text-white/[0.06] select-none">{id}</span>
                <div className="relative">
                  <p className="text-[10px] font-bold tracking-[0.22em] text-gold-400 uppercase">Curso · {c.audience}</p>
                  <h2 className="mt-1 font-display text-4xl font-bold tracking-wider text-white">{id}</h2>
                  <p className="mt-0.5 text-sm font-medium text-white/80">{c.name}</p>
                </div>
                <span className="relative grid size-11 shrink-0 place-items-center rounded-2xl bg-white/10 text-white ring-1 ring-white/15 transition group-hover:bg-brand-600 group-hover:ring-brand-400">
                  <ArrowRight className="size-5 transition group-hover:translate-x-0.5" />
                </span>
              </div>
              <div className="flex flex-1 flex-col gap-4 p-6">
                <p className="text-sm text-ink-2">{c.description}</p>
                <dl className="grid gap-2.5 text-xs text-ink-3 sm:grid-cols-2">
                  <div className="flex items-start gap-2">
                    <Timer className="mt-px size-4 shrink-0 text-brand-600 dark:text-brand-400" />
                    <span>
                      <dt className="inline font-semibold text-ink-2">Duração mínima: </dt>
                      <dd className="inline">
                        {c.minMinutes[0]} min ({c.minMinutes[1]} min se todos caírem)
                      </dd>
                    </span>
                  </div>
                  <div className="flex items-start gap-2">
                    <Users className="mt-px size-4 shrink-0 text-brand-600 dark:text-brand-400" />
                    <span>
                      <dt className="inline font-semibold text-ink-2">Alunos: </dt>
                      <dd className="inline">até {MAX_STUDENTS} por aplicação</dd>
                    </span>
                  </div>
                  <div className="flex items-start gap-2 sm:col-span-2">
                    <MapPin className="mt-px size-4 shrink-0 text-brand-600 dark:text-brand-400" />
                    <span>
                      <dt className="inline font-semibold text-ink-2">Local: </dt>
                      <dd className="inline">{PLACES[id]}</dd>
                    </span>
                  </div>
                </dl>
                <span className="mt-auto inline-flex items-center gap-1.5 pt-1 text-xs font-semibold text-brand-700 dark:text-brand-400">
                  Abrir roteiro <ArrowRight className="size-4 transition group-hover:translate-x-1" />
                </span>
              </div>
            </button>
          );
        })}
      </div>

      <Card className="mt-6">
        <CardHeader icon={<Clock className="size-5" />} title="Antes de começar" subtitle="Lembretes da aplicação" />
        <ul className="grid gap-3 p-5 text-sm text-ink-2 md:grid-cols-3">
          <li className="rounded-xl bg-sunken p-4">
            <p className="font-semibold text-ink">Siga o roteiro na ordem</p>
            <p className="mt-1 text-xs text-ink-3">Clique em cada fala para copiar. Pular uma fala dispara o aviso de pulo de linhas.</p>
          </li>
          <li className="rounded-xl bg-sunken p-4">
            <p className="font-semibold text-ink">Registre em até 20 minutos</p>
            <p className="mt-1 text-xs text-ink-3">Ao terminar, use "Registrar": o curso e o início já vão preenchidos no formulário.</p>
          </li>
          <li className="rounded-xl bg-sunken p-4">
            <p className="font-semibold text-ink">Comprove as quedas</p>
            <p className="mt-1 text-xs text-ink-3">Aluno que caiu precisa de um link de comprovação (print) no registro.</p>
          </li>
        </ul>
      </Card>
    </div>
  );
}
