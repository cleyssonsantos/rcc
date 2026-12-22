import { describe, expect, it } from 'vitest';
import { parseBBCode, plainText, safeColor, safeFont, safeHref, safeImage, safeSize, type BBNode } from './bbcode';
import {
  buildBBCode,
  decodeEntities,
  isReady,
  offsetFromUrl,
  parseLatestOrder,
  previousPageOffsets,
  proposalChecks,
  typeLine,
  type Proposal,
} from './proposal';
import { insertAround, insertAtLine } from './editor';
import { parseForumUsername } from '../services/forum';

const base: Proposal = {
  authors: ['SrgCleysson'],
  order: 13,
  type: 'Correção',
  synthesis: 'Corrigir erro de digitação no script da aula 2',
  explanation: 'No script da aula 2 está escrito "ofisial" no lugar de "oficial".',
  sentToLeadership: false,
};

describe('BBCode da proposta', () => {
  it('marca o tipo certo, mantendo a ordem antiga e acrescentando Correção no fim', () => {
    expect(typeLine('Projeto')).toBe('(X) Projeto  ( ) Sugestão  ( ) Correção');
    expect(typeLine('Sugestão')).toBe('( ) Projeto  (X) Sugestão  ( ) Correção');
    expect(typeLine('Correção')).toBe('( ) Projeto  ( ) Sugestão  (X) Correção');
    expect(typeLine(null)).toBe('( ) Projeto  ( ) Sugestão  ( ) Correção');
  });

  it('gera o mesmo formato da ouvidoria antiga', () => {
    expect(buildBBCode(base)).toBe(
      [
        '[b]Nick:[/b] SrgCleysson',
        '[b]Número de ordem:[/b] 13',
        '( ) Projeto  ( ) Sugestão  (X) Correção',
        '[b]Síntese:[/b] Corrigir erro de digitação no script da aula 2',
        '',
        '[b]Explicação:[/b]',
        'No script da aula 2 está escrito "ofisial" no lugar de "oficial".',
        '',
        '[b]Status:[/b] Aguardando análise.',
      ].join('\n'),
    );
  });

  it('junta coautores com " / " e usa o status de enviado à liderança', () => {
    const out = buildBBCode({ ...base, authors: ['SrgCleysson', ' Fulano ', ''], sentToLeadership: true });
    expect(out.split('\n')[0]).toBe('[b]Nick:[/b] SrgCleysson / Fulano');
    expect(out.endsWith('[b]Status:[/b] Enviado à liderança.')).toBe(true);
  });

  it('o post gerado é reconhecido pela detecção do número de ordem (antiga e nova)', () => {
    // o fórum transforma [b]…[/b] em <strong>…</strong>
    const html = buildBBCode(base).replace(/\[b\]/g, '<strong>').replace(/\[\/b\]/g, '</strong>');
    expect(parseLatestOrder(html)).toBe(13);
    const legacy = [...html.matchAll(/<strong>Número de ordem:<\/strong>\s*(\d+)/gi)].map((m) => Number(m[1]));
    expect(legacy).toEqual([13]);
  });

  it('valida os campos obrigatórios', () => {
    expect(isReady(base)).toBe(true);
    const bad = proposalChecks({ ...base, type: null, order: null, synthesis: 'curta', explanation: 'pouco' });
    expect(bad.filter((c) => !c.ok).map((c) => c.id)).toEqual(['type', 'order', 'synthesis', 'explanation']);
    expect(isReady({ ...base, order: 0 })).toBe(false);
    expect(isReady({ ...base, synthesis: 'x'.repeat(181) })).toBe(false);
  });
});

describe('número de ordem', () => {
  it('pega o maior número da página, com ou sem acento em entidade', () => {
    const html = `
      <div class="post"><strong>Nick:</strong> A<br><strong>Número de ordem:</strong> 10<br></div>
      <div class="post"><strong>N&uacute;mero de ordem:</strong>&nbsp;12</div>
      <div class="post"><b>N&#250;mero de ordem:</b> 11</div>
      <script>var x = "Número de ordem: 999";</script>`;
    expect(parseLatestOrder(html)).toBe(12);
  });

  it('retorna null quando a página não tem propostas', () => {
    expect(parseLatestOrder('<div>Aprovado! Parabéns.</div>')).toBeNull();
  });

  it('decodifica entidades comuns', () => {
    expect(decodeEntities('N&uacute;mero &amp; ordem&#58; &#x31;')).toBe('Número & ordem: 1');
  });

  it('acha as páginas anteriores pela paginação', () => {
    const html = '<a href="/t24419-cfo-ouvidoria">1</a><a href="/t24419p15-cfo-ouvidoria">2</a><a href="/t24419p30-cfo-ouvidoria">3</a><a href="/t999p45-x">x</a>';
    expect(previousPageOffsets(html, 24419, 45)).toEqual([30, 15, 0]);
    expect(previousPageOffsets(html, 24419, null)).toEqual([15, 0]);
    expect(offsetFromUrl('https://www.policiarcc.com/t24419p45-cfo-ouvidoria#123', 24419)).toBe(45);
    expect(offsetFromUrl('/t24419-cfo-ouvidoria?view=newest', 24419)).toBe(0);
  });
});

const tag = (n: BBNode) => (n.type === 'tag' ? n : null);

describe('parser de BBCode', () => {
  it('aninha tags e preserva texto', () => {
    const out = parseBBCode('a [b]negrito [i]itálico[/i][/b] c');
    expect(out).toHaveLength(3);
    const b = tag(out[1])!;
    expect(b.name).toBe('b');
    expect(plainText(b.children)).toBe('negrito itálico');
    expect(tag(b.children[1])!.name).toBe('i');
  });

  it('deixa como texto tag sem fechamento, desconhecida ou fechada sem abrir', () => {
    expect(parseBBCode('[b]sem fim')).toEqual([{ type: 'text', text: '[b]sem fim' }]);
    expect(parseBBCode('[xyz]a[/xyz]')).toEqual([{ type: 'text', text: '[xyz]a[/xyz]' }]);
    expect(parseBBCode('a[/b]')).toEqual([{ type: 'text', text: 'a[/b]' }]);
  });

  it('fecha corretamente quando uma tag interna ficou aberta', () => {
    const out = parseBBCode('[b]x [i]y[/b]');
    const b = tag(out[0])!;
    expect(plainText(b.children)).toBe('x [i]y');
  });

  it('não interpreta nada dentro de [code]', () => {
    const out = parseBBCode('[code][b]cru[/b][/code] depois');
    const code = tag(out[0])!;
    expect(code.name).toBe('code');
    expect(code.children).toEqual([{ type: 'text', text: '[b]cru[/b]' }]);
    expect(out[1]).toEqual({ type: 'text', text: ' depois' });
  });

  it('lê atributos com e sem aspas', () => {
    expect(tag(parseBBCode('[quote="SrgCleysson"]oi[/quote]')[0])!.attr).toBe('SrgCleysson');
    expect(tag(parseBBCode('[color=#2e5c18]v[/color]')[0])!.attr).toBe('#2e5c18');
  });

  it('entende listas com [*]', () => {
    const list = tag(parseBBCode('[list][*]um[*]dois[/list]')[0])!;
    expect(list.children.filter((c) => c.type === 'tag' && c.name === '*')).toHaveLength(2);
  });

  it('bloqueia links, imagens e estilos perigosos', () => {
    expect(safeHref('javascript:alert(1)')).toBeNull();
    expect(safeHref('//evil.com')).toBeNull();
    expect(safeHref('https://www.policiarcc.com/t1-x')).toBe('https://www.policiarcc.com/t1-x');
    expect(safeHref('/t24419-cfo-ouvidoria')).toBe('/t24419-cfo-ouvidoria');
    expect(safeHref('www.habbo.com.br')).toBe('https://www.habbo.com.br');
    expect(safeImage('data:image/png;base64,AAA')).toBeNull();
    expect(safeImage('https://i.imgur.com/a.png')).toBe('https://i.imgur.com/a.png');
    expect(safeColor('red;background:url(x)')).toBeNull();
    expect(safeColor('#FBBF24')).toBe('#FBBF24');
    expect(safeColor('Gold')).toBe('gold');
    expect(safeSize('200')).toBe(48);
    expect(safeSize('abc')).toBeNull();
    expect(safeFont('Arial; color:red')).toBeNull();
    expect(safeFont('Times New Roman')).toBe('Times New Roman');
  });
});

describe('editor', () => {
  it('envolve a seleção com a tag', () => {
    expect(insertAround('um dois três', 3, 7, '[b]', '[/b]')).toEqual({ text: 'um [b]dois[/b] três', start: 6, end: 10 });
  });
  it('sem seleção, insere a tag e deixa o cursor no meio', () => {
    expect(insertAround('ab', 1, 1, '[i]', '[/i]')).toEqual({ text: 'a[i][/i]b', start: 4, end: 4 });
  });
  it('insere em linha própria', () => {
    expect(insertAtLine('texto', 5, '[hr]')).toEqual({ text: 'texto\n[hr]\n', start: 11, end: 11 });
    expect(insertAtLine('', 0, '[hr]')).toEqual({ text: '[hr]\n', start: 5, end: 5 });
  });
});

describe('login no fórum', () => {
  it('lê o nick e ignora visitante', () => {
    expect(parseForumUsername('<script>_userdata["username"] = "SrgCleysson";</script>')).toBe('SrgCleysson');
    expect(parseForumUsername('<script>_userdata["username"] = "Convidado";</script>')).toBeNull();
    expect(parseForumUsername('<html></html>')).toBeNull();
  });
});
