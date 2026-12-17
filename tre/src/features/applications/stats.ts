// Números calculados a partir dos registros da planilha (sem backend novo).
import type { ApplicationRecord, RankingEntry } from '../../services/applications';

export interface Summary {
  applications: number;
  cas: number;
  cfs: number;
  /** alunos avaliados (aprovado + reprovado + caiu) */
  students: number;
  approved: number;
  rejected: number;
  fell: number;
}

export function summarize(records: readonly ApplicationRecord[]): Summary {
  const s: Summary = { applications: records.length, cas: 0, cfs: 0, students: 0, approved: 0, rejected: 0, fell: 0 };
  for (const r of records) {
    if (r.course === 'CAS') s.cas++;
    else if (r.course === 'CFS') s.cfs++;
    for (const st of r.students) {
      const v = st.result.toLowerCase();
      if (v.startsWith('aprov')) s.approved++;
      else if (v.startsWith('reprov')) s.rejected++;
      else if (v.startsWith('caiu')) s.fell++;
      else continue;
      s.students++;
    }
  }
  return s;
}

/** Registros do mês corrente (horário local). */
export function thisMonth(records: readonly ApplicationRecord[], now = new Date()): ApplicationRecord[] {
  return records.filter((r) => {
    if (!r.ts) return false;
    const d = new Date(r.ts);
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  });
}

/** Aplicações por dia nos últimos `days` dias (mais antigo primeiro), para o mini gráfico do início. */
export function dailyCounts(records: readonly ApplicationRecord[], days = 14, now = new Date()): { day: Date; count: number }[] {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (days - 1));
  const out = Array.from({ length: days }, (_, i) => ({ day: new Date(start.getFullYear(), start.getMonth(), start.getDate() + i), count: 0 }));
  for (const r of records) {
    if (!r.ts || r.ts < start.getTime()) continue;
    const idx = Math.floor((r.ts - start.getTime()) / 86_400_000);
    if (idx >= 0 && idx < days) out[idx].count++;
  }
  return out;
}

/** Pontuação, depois total de aplicações, depois nome. */
export function sortRanking(list: readonly RankingEntry[]): RankingEntry[] {
  return [...list].sort((a, b) => b.pontuacao - a.pontuacao || b.total - a.total || a.oficial.localeCompare(b.oficial));
}

/** Situação do aluno num curso: aprovado (com a data) ou o último resultado. */
export function courseStatus(records: readonly ApplicationRecord[], nick: string, course: string): { result: string; postedAt: string; trainer: string } | null {
  const key = nick.trim().toLowerCase();
  const mine = records
    .filter((r) => r.course === course)
    .map((r) => ({ r, s: r.students.find((st) => st.name.trim().toLowerCase() === key) }))
    .filter((x): x is { r: ApplicationRecord; s: NonNullable<typeof x.s> } => !!x.s)
    .sort((a, b) => b.r.ts - a.r.ts);
  if (!mine.length) return null;
  const pick = mine.find((x) => x.s.result.toLowerCase().startsWith('aprov')) ?? mine[0];
  return { result: pick.s.result, postedAt: pick.r.postedAt, trainer: pick.r.trainer };
}
