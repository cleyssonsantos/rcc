import { describe, expect, it } from 'vitest';
import cas from '../content/cas.json';
import cfs from '../content/cfs.json';
import { buildScript, convertItems, htmlToText, type RawItem } from '../content/script';
import { computeSequence, computeSkipped, collectTitles, isSkipAttempt, type Block } from './blocks';
import { analyzeBranches, COURSE_BRANCHES, normalizeBranchHeader, toggleBranch } from './branches';
import { parseCSV } from './csv';
import { brtInputToMs, brtLocalIso, toBRTInputValue } from './dates';
import { looseText, splitNicks } from './text';
import { parseHash, toHash } from '../nav';
import {
  allowedPlaces,
  buildApplicationPayload,
  countApplicationMatches,
  minimumMinutes,
  remainingMs,
  validateApplication,
  validateSubmission,
  type ApplicationData,
  type StudentResult,
} from '../features/register/rules';
import { buildRectificationPayload, countRectificationMatches, validateRectification } from '../features/rectification/rules';
import { gvizString } from '../services/gviz';
import { rowToRecord } from '../services/applications';
import { courseStatus, dailyCounts, sortRanking, summarize } from '../features/applications/stats';

// ---------- CSV ----------
describe('parseCSV', () => {
  it('lê aspas, vírgulas, quebras de linha e aspas escapadas; ignora linhas vazias', () => {
    const text = '"A","B"\n"1","x, y"\n\n"2","linha\nnova ""ok"""\n';
    expect(parseCSV(text)).toEqual([
      ['A', 'B'],
      ['1', 'x, y'],
      ['2', 'linha\nnova "ok"'],
    ]);
  });
});

// ---------- Roteiros ----------
describe('roteiros (cas.json / cfs.json)', () => {
  const casScript = buildScript(cas as RawItem[]);
  const cfsScript = buildScript(cfs as RawItem[]);

  it('trazem as orientações iniciais e falas', () => {
    for (const s of [casScript, cfsScript]) {
      expect(s.instructions.length).toBeGreaterThan(50);
      expect(collectTitles(s.blocks).length).toBeGreaterThan(2);
      const lines = computeSequence(s.blocks, () => true, () => false);
      expect(lines.length).toBeGreaterThan(20);
    }
  });

  it('todas as ramificações configuradas existem no roteiro (com todas as opções)', () => {
    for (const [script, course] of [
      [casScript, 'CAS'],
      [cfsScript, 'CFS'],
    ] as const) {
      const { anchorMap } = analyzeBranches(script.blocks, COURSE_BRANCHES[course]);
      const sets = [...anchorMap.values()];
      expect(sets.map((s) => s.id).sort()).toEqual(COURSE_BRANCHES[course].map((s) => s.id).sort());
      for (const set of sets) {
        const cfg = COURSE_BRANCHES[course].find((c) => c.id === set.id)!;
        expect(new Set(set.options.map((o) => o.key))).toEqual(new Set(cfg.options.map((o) => o.key)));
      }
    }
  });

  it('nenhum texto ficou com HTML ou entidades', () => {
    const walk = (nodes: Block[]): string[] => nodes.flatMap((n) => [n.text, ...(n.children ? walk(n.children) : [])]);
    for (const s of [casScript, cfsScript]) {
      for (const t of walk(s.blocks)) {
        expect(t).not.toMatch(/<\/?[a-z][^>]*>/i);
        expect(t).not.toMatch(/&(nbsp|amp|lt|gt|quot|#\d+);/);
      }
    }
  });

  it('só as falas dos caminhos escolhidos entram na sequência', () => {
    const { branchByGroup } = analyzeBranches(casScript.blocks, COURSE_BRANCHES.CAS);
    const all = computeSequence(casScript.blocks, () => true, () => false);
    const none = computeSequence(casScript.blocks, () => false, (id) => branchByGroup.has(id));
    const onlyApproved = computeSequence(casScript.blocks, (id) => branchByGroup.get(id)?.optionKey === 'aprovado', (id) => branchByGroup.has(id));
    expect(none.length).toBeLessThan(onlyApproved.length);
    expect(onlyApproved.length).toBeLessThan(all.length);
  });
});

describe('convertItems', () => {
  it('converte títulos, falas, orientações, respostas em mais de uma linha, espaços e links', () => {
    const blocks = convertItems([
      { tipo: 'titulo', texto: '<b>INTRODUÇÃO</b>' },
      { tipo: 'texto', texto: 'Olá,&nbsp;soldado!' },
      { tipo: 'descricao', texto: '➜ Aguarde pela confirmação.' },
      { tipo: 'descricao', texto: 'R: Primeira parte' },
      { tipo: 'descricao', texto: 'segunda parte' },
      { tipo: 'descricao', texto: '<span style="font-size: 0px">.</span>' },
      { tipo: 'spoiler', texto: 'APROVAÇÃO: <i class="fas fa-bolt"></i>', conteudo: [{ tipo: 'texto', texto: 'Parabéns!' }] },
      { tipo: 'postagem', links: [{ texto: 'Postar no fórum', url: 'https://x', icone: 'fas fa-pencil-alt' }, { texto: 'RCCSystem', url: 'https://y', icone: 'fas fa-laptop' }] },
    ]);
    expect(blocks.map((b) => b.tag)).toEqual(['title', 'line', 'note', 'answer', 'br', 'group', 'links']);
    expect(blocks[1].text).toBe('Olá, soldado!');
    expect(blocks[2].text).toBe('Aguarde pela confirmação.');
    expect(blocks[3].text).toBe('Primeira parte segunda parte');
    expect(blocks[5]).toMatchObject({ text: 'APROVAÇÃO', children: [{ tag: 'line', text: 'Parabéns!' }] });
    expect(blocks[6].links?.map((l) => l.icon)).toEqual(['post', 'system']);
    expect(normalizeBranchHeader(blocks[5].text)).toBe('aprovacao');
  });

  it('htmlToText decodifica entidades numéricas', () => {
    expect(htmlToText('A&#231;&#xE3;o <br>ok')).toBe('Ação \nok');
  });
});

describe('sequência e pulos', () => {
  const seq = ['a', 'b', 'c', 'd'];
  it('detecta pulos', () => {
    expect(isSkipAttempt(seq, new Set(['a']), 'c')).toBe(true);
    expect(isSkipAttempt(seq, new Set(['a']), 'b')).toBe(false);
    expect([...computeSkipped(seq, new Set(['a', 'c']))]).toEqual(['b']);
  });
  it('toggleBranch: exclusivo troca, múltiplo acumula', () => {
    expect(toggleBranch('exclusive', ['slide'], 'classico')).toEqual(['classico']);
    expect(toggleBranch('exclusive', ['slide'], 'slide')).toEqual([]);
    expect(toggleBranch('multiple', ['aprovado'], 'reprovado')).toEqual(['aprovado', 'reprovado']);
    expect(toggleBranch('multiple', ['aprovado', 'reprovado'], 'aprovado')).toEqual(['reprovado']);
  });
});

// ---------- Registro ----------
const NOW = Date.parse('2026-12-17T15:00:00-03:00');
const base: ApplicationData = {
  applicator: 'SrgCleysson',
  course: 'CAS',
  startTime: '2026-12-17T14:50',
  students: ['!Revel', 'Lucena2323'],
  place: 'Sala de Treinos 1',
  watchedByTre2: 'Não',
  comments: '',
};
const ok = (names: string[]): StudentResult[] => names.map((name) => ({ name, verdict: 'Aprovado', proof: '' }));

describe('regras do registro', () => {
  it('locais permitidos por curso, alunos e TRE.2', () => {
    expect(allowedPlaces('CFS', 1, 'Não')).toHaveLength(5);
    expect(allowedPlaces('CAS', 1, 'Não')).toEqual(['Centro de Instruções', 'Corredor Principal', 'Corredor dos Treinadores']);
    expect(allowedPlaces('CAS', 1, 'Sim')).toContain('Cubículo do Batalhão Auxiliar');
    expect(allowedPlaces('CAS', 2, 'Não')).toContain('Sala de Treinos 5');
  });

  it('valida os dados da aplicação', () => {
    expect(validateApplication(base, NOW)).toEqual([]);
    expect(validateApplication({ ...base, students: ['a', 'A'] }, NOW)).toContain('Não repita o mesmo aluno.');
    expect(validateApplication({ ...base, students: ['srgcleysson'] }, NOW)).toContain('O aplicador não pode constar como aluno.');
    expect(validateApplication({ ...base, students: ['a', 'b', 'c', 'd'] }, NOW)).toContain('Informe de 1 a 3 alunos, separados por /.');
    expect(validateApplication({ ...base, startTime: '2026-12-17T15:30' }, NOW)).toContain('Informe um início válido, que não esteja no futuro.');
    expect(validateApplication({ ...base, students: ['solo'] }, NOW)).toContain('Selecione um local permitido para esta aplicação.');
  });

  it('duração mínima: normal x todos caíram', () => {
    expect(minimumMinutes('CAS', ok(['a']))).toBe(4);
    expect(minimumMinutes('CFS', ok(['a']))).toBe(7);
    expect(minimumMinutes('CFS', [{ name: 'a', verdict: 'Caiu', proof: 'https://x' }])).toBe(4);
    const cfs = { ...base, course: 'CFS' as const, startTime: '2026-12-17T14:55' };
    expect(remainingMs(cfs, ok(base.students), NOW)).toBe(2 * 60_000);
    expect(validateSubmission(cfs, ok(base.students), NOW)).toContain('Esta aplicação exige pelo menos 7 minutos. Aguarde mais 2 minuto(s).');
  });

  it('exige resultado e comprovação das quedas', () => {
    expect(validateSubmission(base, [{ name: '!Revel', verdict: '', proof: '' }, ...ok(['Lucena2323'])], NOW)).toContain('Selecione o resultado de cada aluno.');
    expect(validateSubmission(base, [{ name: '!Revel', verdict: 'Caiu', proof: 'imgur' }, ...ok(['Lucena2323'])], NOW)).toContain('Informe um link válido de comprovação para cada queda.');
    expect(validateSubmission(base, ok(base.students), NOW)).toEqual([]);
  });

  it('payload igual ao da central antiga (3 resultados, completando com "Não houve")', () => {
    const p = buildApplicationPayload(base, ok(base.students), new Date(NOW));
    expect(p.postedAt).toBe('2026-12-17T15:00:00');
    expect(Object.keys(p)).toEqual(['postedAt', 'applicator', 'course', 'startTime', 'students', 'place', 'watchedByTre2', 'comments', 'verdicts']);
    expect(p.verdicts).toHaveLength(3);
    expect(p.verdicts[2]).toEqual({ name: '', verdict: 'Não houve', proof: '' });
  });

  it('confere a linha nova na planilha sem diferenciar acentos/maiúsculas', () => {
    const row = ['09/12/2026 15:25:54', 'srgcleysson', 'CAS', '09/12/2026 14:59:00', 'Sala de Treinos 1', '!Revel / Lucena2323', 'Aprovado', 'Aprovado', 'Não houve', 'Não', '', ''];
    expect(countApplicationMatches([row, row.map((c) => c.replace('Sala', 'Cubículo'))], base)).toBe(1);
  });
});

describe('retificação', () => {
  const d = { applicator: ' SrgCleysson ', row: '100', error: ' Errei ', correction: ' Corrigir ' };
  it('valida a linha', () => {
    expect(validateRectification(d)).toEqual([]);
    expect(validateRectification({ ...d, row: '0' })).toContain('Informe um número inteiro positivo para a linha da planilha.');
    expect(validateRectification({ ...d, row: '1.5' })).toHaveLength(1);
  });
  it('payload aparado e com o nome da planilha', () => {
    const p = buildRectificationPayload(d, new Date(NOW));
    expect(p).toEqual({ postedAt: '2026-12-17T15:00:00', applicator: 'SrgCleysson', sheet: 'Treinamentos Básicos (CAS e CFS)', row: '100', error: 'Errei', correction: 'Corrigir' });
    expect(countRectificationMatches([['17/12/2026 15:00:00', 'SrgCleysson', 'Treinamentos Básicos (CAS e CFS)', '100', 'Errei', 'Corrigir']], { ...d, applicator: 'SrgCleysson', error: 'Errei', correction: 'Corrigir' })).toBe(1);
  });
});

// ---------- Planilha / serviços ----------
describe('gviz e registros', () => {
  it('gvizString escolhe as aspas', () => {
    expect(gvizString('abc')).toBe("'abc'");
    expect(gvizString("o'neil")).toBe('"o\'neil"');
    expect(gvizString(`a'b"c`)).toBeNull();
  });

  it('rowToRecord junta alunos e resultados', () => {
    const r = rowToRecord(['09/12/2026 15:25:54', '-Harold.Ulric', 'CAS', '09/12/2026 14:59:00', 'Sala de Treinos 1', '!Revel / Lucena2323', 'Caiu', 'Aprovado', 'Não houve', 'Não', '', 'https://imgur.com/a/x']);
    expect(r.students).toEqual([
      { name: '!Revel', result: 'Caiu' },
      { name: 'Lucena2323', result: 'Aprovado' },
    ]);
    expect(r.ts).toBeGreaterThan(0);
  });

  it('estatísticas, situação do aluno e ranking', () => {
    const rec = (date: string, course: string, students: [string, string][]) =>
      rowToRecord([date, 'X', course, '', '', students.map((s) => s[0]).join(' / '), ...students.map((s) => s[1]), '', '', '']);
    const list = [rec('17/12/2026 10:00:00', 'CAS', [['a', 'Reprovado']]), rec('16/12/2026 10:00:00', 'CAS', [['a', 'Aprovado'], ['b', 'Caiu']]), rec('15/12/2026 10:00:00', 'CFS', [['a', 'Reprovado']])];
    expect(summarize(list)).toMatchObject({ applications: 3, cas: 2, cfs: 1, students: 4, approved: 1, rejected: 2, fell: 1 });
    expect(courseStatus(list, 'A', 'CAS')).toMatchObject({ result: 'Aprovado', postedAt: '16/12/2026 10:00:00' });
    expect(courseStatus(list, 'a', 'CFS')?.result).toBe('Reprovado');
    expect(courseStatus(list, 'z', 'CAS')).toBeNull();
    const days = dailyCounts(list, 3, new Date(2026, 11, 17, 20));
    expect(days.map((d) => d.count)).toEqual([1, 1, 1]);
    expect(sortRanking([{ oficial: 'b', cas: 0, cfs: 0, total: 1, pontuacao: 5 }, { oficial: 'a', cas: 0, cfs: 0, total: 2, pontuacao: 5 }]).map((e) => e.oficial)).toEqual(['a', 'b']);
  });
});

// ---------- Utilitários ----------
describe('datas, texto e rotas', () => {
  it('horário de Brasília', () => {
    const d = new Date('2026-12-17T18:05:09Z');
    expect(toBRTInputValue(d)).toBe('2026-12-17T15:05');
    expect(brtLocalIso(d)).toBe('2026-12-17T15:05:09');
    expect(brtInputToMs('2026-12-17T15:05')).toBe(Date.parse('2026-12-17T18:05:00Z'));
  });
  it('texto', () => {
    expect(splitNicks(' a / b //c ')).toEqual(['a', 'b', 'c']);
    expect(looseText('  Cubículo   do  BATALHÃO ')).toBe('cubiculo do batalhao');
  });
  it('rotas por hash', () => {
    expect(parseHash('#consulta/%21Revel')).toEqual({ view: 'consulta', param: '!Revel' });
    expect(toHash({ view: 'consulta', param: '-Harold.Ulric' })).toBe('consulta/-Harold.Ulric');
    expect(parseHash('#aulas/cas')).toEqual({ view: 'classes', param: 'cas' });
    expect(parseHash('#nada')).toEqual({ view: 'home' });
  });
});
