import { describe, expect, it } from 'vitest';
import { computeProfessorStats } from './stats';

const h = (endTime: string, className: string, professor: string, students = 'A') => ({ endTime, startTime: '-', className, professor, students, verdict: 'Aprovado' });

describe('estatísticas do professor', () => {
  it('conta aulas (postagens) e alunos do mês, total e posição', () => {
    const history = [
      h('10/03/2026 10:00:00', 'Ciências Militares', 'Foo', 'A'),
      h('10/03/2026 10:00:00', 'Ciências Militares', 'foo', 'B'),
      h('12/03/2026 11:00:00', 'Carreira Militar', 'Foo', 'C'),
      h('20/02/2026 11:00:00', 'Carreira Militar', 'Foo', 'D'),
      h('12/03/2026 12:00:00', 'Carreira Militar', 'Bar', 'E'),
    ];
    const ranking = { headers: ['#', 'Nick'], data: [['1', 'Bar'], ['2', 'FOO'], ['', '']] };
    const s = computeProfessorStats(history, ranking, 'Foo', new Date(2026, 2, 15));
    expect(s.lessonsThisMonth).toBe(2);
    expect(s.studentsThisMonth).toBe(3);
    expect(s.totalLessons).toBe(3);
    expect(s.rank).toBe(2);
    expect(s.rankTotal).toBe(2);
    expect(s.recent[0].endTime).toBe('12/03/2026 11:00:00');
  });
});
