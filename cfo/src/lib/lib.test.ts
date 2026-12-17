import { describe, expect, it } from 'vitest';
import { parseTSV, parseTSVLine } from './tsv';
import { joinPt, splitNicks } from './text';
import { brtTimestamp, formatShortDate, inputValueToPtBR, parseSheetDate, toBRTInputValue } from './dates';
import { convertBBCodeToHtml, safeHref, stripTags, tokenizeRich } from './bbcode';
import { computeSequence, computeSkipped, groupNodes, initProceduresToBlocks, isSkipAttempt, parseRowsToBlocks, rowsToContentRows, type Block } from './blocks';
import { analyzeBranches, LESSON_BRANCHES, normalizeBranchHeader } from './branches';

describe('tsv', () => {
  it('separa por TAB e remove aspas externas', () => {
    expect(parseTSVLine('a\t"b ""x"""\t c ')).toEqual(['a', 'b "x"', 'c']);
  });
  it('TAB entre aspas não separa', () => {
    expect(parseTSVLine('"a\tb"\tc')).toEqual(['a\tb', 'c']);
  });
  it('quebra linhas antes de olhar aspas (igual ao antigo)', () => {
    expect(parseTSV('a\tb\r\nc\td')).toEqual([['a', 'b'], ['c', 'd']]);
    expect(parseTSV('   ')).toEqual([]);
    expect(parseTSV('')).toEqual([]);
  });
});

describe('text', () => {
  it('joinPt', () => {
    expect(joinPt(['A'])).toBe('A');
    expect(joinPt(['A', 'B'])).toBe('A e B');
    expect(joinPt(['A', 'B', 'C'])).toBe('A, B e C');
  });
  it('splitNicks', () => {
    expect(splitNicks(' ,Raity / Foo//Bar ')).toEqual([',Raity', 'Foo', 'Bar']);
  });
});

describe('dates', () => {
  const d = new Date('2026-03-13T18:05:09Z'); // 15:05:09 em Brasília
  it('datas em BRT', () => {
    expect(toBRTInputValue(d)).toBe('2026-03-13T15:05');
    expect(brtTimestamp(d)).toBe('13/03/2026 15:05:09');
  });
  it('formato da coluna Início', () => {
    expect(inputValueToPtBR('2026-03-13T15:00')).toBe('13/03/2026 15:00');
    expect(inputValueToPtBR('')).toBe('-');
  });
  it('lê datas da planilha', () => {
    expect(parseSheetDate('13/03/2026 15:00:30')?.getTime()).toBe(new Date(2026, 2, 13, 15, 0, 30).getTime());
    expect(parseSheetDate('')).toBeNull();
  });
  it('formato da consulta', () => {
    expect(formatShortDate('13/03/2026 15:00')).toBe('13 mar 2026 15:00');
    expect(formatShortDate(new Date(2026, 0, 2, 3, 4))).toBe('02 jan 2026 03:04');
    expect(formatShortDate(undefined)).toBe('Data não informada');
  });
});

describe('bbcode', () => {
  it('converte o subconjunto suportado', () => {
    expect(convertBBCodeToHtml('[b]a[/b][I]b[/I][color=red]c[/color][url=http://x]d[/url][br]')).toBe(
      '<b>a</b><i>b</i><color=red>c</color><a href="http://x">d</a><br>',
    );
  });
  it('stripTags (texto copiado)', () => {
    expect(stripTags('<b>Olá</b><br>mundo')).toBe('Olá mundo');
  });
  it('tokeniza estilos, cores aninhadas e links', () => {
    const t = tokenizeRich('<b>a</b><color=red>b<color=blue>c</color>d</color><a href="#x">e</a><br>');
    expect(t).toEqual([
      { kind: 'text', text: 'a', style: { fontWeight: 'bold', fontStyle: 'normal', textDecoration: 'none', color: 'inherit' } },
      { kind: 'text', text: 'b', style: { fontWeight: 'normal', fontStyle: 'normal', textDecoration: 'none', color: 'red' } },
      { kind: 'text', text: 'c', style: { fontWeight: 'normal', fontStyle: 'normal', textDecoration: 'none', color: 'blue' } },
      { kind: 'text', text: 'd', style: { fontWeight: 'normal', fontStyle: 'normal', textDecoration: 'none', color: 'red' } },
      { kind: 'text', text: 'e', style: { fontWeight: 'normal', fontStyle: 'normal', textDecoration: 'none', color: 'inherit' }, href: '#x', target: '_self' },
      { kind: 'br' },
    ]);
  });
  it('bloqueia links perigosos', () => {
    expect(safeHref('javascript:alert(1)')).toBeNull();
    expect(safeHref('https://a.com')).toBe('https://a.com');
    expect(safeHref('/t123-topico')).toBe('/t123-topico');
  });
});

const rows = (spec: [string, string?, string?][]) => rowsToContentRows(spec.map(([a, b = '', c = '']) => [a, b, c]));

describe('blocks', () => {
  it('ignora linhas sem tag e normaliza a tag', () => {
    expect(rows([[' LINE ', 'x'], ['', 'y']])).toEqual([{ tag: 'line', content: 'x', extra: '' }]);
  });
  it('aninha s1/s2 e s3/s4 com ids determinísticos', () => {
    const b = parseRowsToBlocks(rows([['title', 'T'], ['s1', 'G'], ['line', 'a'], ['s3', 'H'], ['line', 'b'], ['s4'], ['s2'], ['line', 'c']]));
    expect(b.map((x) => [x.id, x.tag, x.type])).toEqual([['r0', 'title', 'leaf'], ['r1', 's1', 'group'], ['r7', 'line', 'leaf']]);
    expect(b[1].children!.map((x) => x.id)).toEqual(['r2', 'r3']);
    expect(b[1].children![1].children!.map((x) => [x.id, x.parentId])).toEqual([['r4', 'r3']]);
    expect(b[1].level).toBe(1);
    expect(b[1].children![1].level).toBe(2);
  });
  it('s2 solto no topo encerra o roteiro (comportamento herdado)', () => {
    expect(parseRowsToBlocks(rows([['line', 'a'], ['s2'], ['line', 'b']])).length).toBe(1);
  });
  it('procedimentos iniciais', () => {
    expect(initProceduresToBlocks([['A'], [''], ['B']]).map((b) => [b.tag, b.content])).toEqual([['mst', 'Procedimentos Iniciais'], ['att1', 'A'], ['att1', 'B']]);
    expect(initProceduresToBlocks([])).toEqual([]);
  });
  it('agrupa mex e p+rep', () => {
    const g = groupNodes(parseRowsToBlocks(rows([['mex', '1'], ['mex', '2'], ['p', 'Q'], ['rep', 'R'], ['line', 'x']])));
    expect(g.map((n) => n.tag)).toEqual(['mex-group', 'qa-group', 'line']);
  });
});

describe('sequência e pulo de linha', () => {
  const blocks: Block[] = parseRowsToBlocks(
    rows([
      ['title', 'Início'],
      ['line', 'a'],
      ['s1', '[MÉTODO VIA SLIDE]'],
      ['line', 'slide'],
      ['s2'],
      ['s1', '[MÉTODO CLÁSSICO]'],
      ['line', 'classico'],
      ['s2'],
      ['p', 'pergunta'],
      ['rep', 'resposta'],
      ['line', 'fim'],
    ]),
  );
  const { branchByGroup, anchorMap } = analyzeBranches(blocks, LESSON_BRANCHES.admin);

  it('reconhece os grupos de ramificação pelo título', () => {
    expect(normalizeBranchHeader('[MÉTODO  CLÁSSICO]')).toBe('metodo classico');
    expect([...branchByGroup.values()]).toEqual([
      { setId: 'metodo', optionKey: 'slide' },
      { setId: 'metodo', optionKey: 'classico' },
    ]);
    expect([...anchorMap.values()][0].options.map((o) => o.key)).toEqual(['slide', 'classico']);
  });

  it('sem escolha, nenhum caminho da ramificação entra na sequência', () => {
    const seq = computeSequence(blocks, () => false, (id) => branchByGroup.has(id));
    expect(seq).toEqual(['r0', 'r1', 'r8', 'r10']);
  });

  it('só o caminho escolhido entra; o outro não gera pulo', () => {
    const sel = { metodo: 'classico' } as Record<string, string>;
    const active = (id: string) => sel[branchByGroup.get(id)!.setId] === branchByGroup.get(id)!.optionKey;
    const seq = computeSequence(blocks, active, (id) => branchByGroup.has(id));
    expect(seq).toEqual(['r0', 'r1', 'r6', 'r8', 'r10']);
    const clicked = new Set(['r0', 'r1', 'r6', 'r8']);
    expect([...computeSkipped(seq, clicked)]).toEqual([]);
    expect(isSkipAttempt(seq, clicked, 'r10')).toBe(false);
  });

  it('pular de verdade é detectado', () => {
    const seq = ['a', 'b', 'c', 'd'];
    const clicked = new Set(['a']);
    expect(isSkipAttempt(seq, clicked, 'c')).toBe(true);
    expect(isSkipAttempt(seq, clicked, 'b')).toBe(false);
    expect(isSkipAttempt(seq, clicked, 'fora-da-sequencia')).toBe(false);
    expect([...computeSkipped(seq, new Set(['a', 'c']))]).toEqual(['b']);
  });
});

describe('demonstração: roteiro embaralhado', async () => {
  const { maskText, maskBlocks } = await import('./demoMask');

  it('troca letras e números, mantém tamanho, pontuação, formatação e {USERNAME}', () => {
    const src = '[b]Olá, {USERNAME}![/b] Aula nº 3 começa às 18h.[br][color=#c00]Atenção[/color]';
    const out = maskText(src);
    expect(out).toHaveLength(src.length);
    expect(out).toMatch(/^\[b\][A-Z][a-z][a-z], \{USERNAME\}!\[\/b\] [A-Z][a-z]{3} [a-z]{2} \d [a-z]{6} [a-z]{2}s? ?/);
    expect(out).toContain('[br][color=#c00]');
    expect(out).not.toMatch(/Aula|começa|Atenção/);
  });

  it('não deixa passar links nem texto em atributos', () => {
    const out = maskText('[url=https://docs.google.com/x]slide[/url] <a href="https://x.com" title="Segredo">ok</a> [spoiler=Resposta]y[/spoiler]');
    expect(out).toContain('[url=#]');
    expect(out).toContain('<a href="#">');
    expect(out).not.toMatch(/google|x\.com|Segredo|Resposta|slide/);
  });

  it('mantém os títulos de ramificação, então a verificação de pulo de linha continua igual', () => {
    const rows = rowsToContentRows([
      ['line', 'Bom dia'],
      ['s1', 'Método via Slide'],
      ['line', 'Abra o slide'],
      ['s2'],
      ['s1', 'Método Clássico'],
      ['line', 'Explique'],
      ['s2'],
      ['s1', 'Curiosidades'],
      ['line', 'Extra'],
      ['s2'],
    ]);
    const blocks = parseRowsToBlocks(rows);
    const masked = maskBlocks(blocks);
    expect(masked.map((b) => b.id)).toEqual(blocks.map((b) => b.id));
    expect(masked[1].content).toBe('Método via Slide');
    expect(masked[2].content).toBe('Método Clássico');
    expect(masked[3].content).not.toBe('Curiosidades');
    expect(masked[1].children![0].content).not.toBe('Abra o slide');
    const real = analyzeBranches(blocks, LESSON_BRANCHES.admin);
    const demo = analyzeBranches(masked, LESSON_BRANCHES.admin);
    expect([...demo.branchByGroup]).toEqual([...real.branchByGroup]);
  });
});
