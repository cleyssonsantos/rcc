import { parseSheetDate } from '../../lib/dates';
import { sameNick } from '../../lib/text';
import type { HistoryEntry, Ranking } from '../../services/sheets';

export interface ProfessorStats {
  lessonsThisMonth: number;
  studentsThisMonth: number;
  totalLessons: number;
  rank: number | null;
  rankTotal: number;
  recent: HistoryEntry[];
}

// Cada linha do histórico é um aluno; uma "aula" é o conjunto de linhas
// postadas juntas (mesmo carimbo de data/hora + mesma disciplina).
const lessonKey = (h: HistoryEntry) => `${h.endTime}|${h.className}`;

export function computeProfessorStats(history: HistoryEntry[], ranking: Ranking | undefined, nick: string, now = new Date()): ProfessorStats {
  const mine = history.filter((h) => sameNick(h.professor, nick));
  const inMonth = mine.filter((h) => {
    const d = parseSheetDate(h.endTime);
    return !!d && d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  });
  const sorted = [...mine].sort((a, b) => (parseSheetDate(b.endTime)?.getTime() ?? 0) - (parseSheetDate(a.endTime)?.getTime() ?? 0));
  const rows = (ranking?.data ?? []).filter((r) => r.some((c) => c && c.trim()));
  const rankIndex = rows.findIndex((r) => r.some((c) => sameNick(c, nick)));
  return {
    lessonsThisMonth: new Set(inMonth.map(lessonKey)).size,
    studentsThisMonth: inMonth.length,
    totalLessons: new Set(mine.map(lessonKey)).size,
    rank: rankIndex >= 0 ? rankIndex + 1 : null,
    rankTotal: rows.length,
    recent: sorted.slice(0, 5),
  };
}
