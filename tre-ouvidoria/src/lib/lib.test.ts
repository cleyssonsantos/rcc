import { describe, expect, it } from 'vitest';
import { parseBBCode, plainText, safeColor, safeFont, safeHref, safeImage, safeSize, type BBNode } from './bbcode';
import {
  buildBBCode,
  CONFIDENTIAL_NOTICE,
  decodeEntities,
  formatOrder,
  offsetFromUrl,
  parseLatestOrder,
  parseProposals,
  previousPageOffsets,
  proposalChecks,
  typeLine,
  verdictStatus,
  type Proposal,
} from './proposal';
import { mpSubject } from '../config';
import { parseMinistry } from '../services/ministry';
import { insertAround, insertAtLine } from './editor';
import { parseForumUsername } from '../services/forum';

const base: Proposal = {
  authors: ['SrgCleysson'],
  order: 8,
  orderWidth: 2,
  type: 'Correção',
  theme: 'Corrigir erro de digitação no script do CAS',
  body: 'No script do CAS está escrito "soudado" no lugar de "soldado".',
  confidential: false,
};

describe('BBCode da proposta (modelo oficial da TRE)', () => {
  it('marca o tipo certo, com Correção no fim da linha', () => {
    expect(typeLine('Projeto')).toBe('(X) Projeto ( ) Sugestão ( ) Correção');
    expect(typeLine('Sugestão')).toBe('( ) Projeto (X) Sugestão ( ) Correção');
    expect(typeLine('Correção')).toBe('( ) Projeto ( ) Sugestão (X) Correção');
  });

  it('gera o post no formato do modelo de postagem', () => {
    expect(buildBBCode(base)).toBe(
      [
        '[b]Nickname:[/b] SrgCleysson',
        '[b]Ordem:[/b] 08',
        '[b]Tipo de envio: [/b]( ) Projeto ( ) Sugestão (X) Correção',
        '[b]Tema: [/b]Corrigir erro de digitação no script do CAS',
        '[b]Proposta:[/b] No script do CAS está escrito "soudado" no lugar de "soldado".',
        '',
        '[b]Veredito:[/b] Aguardando análise.',
      ].join('\n'),
    );
  });

  it('separa os autores com " / " como manda a regra', () => {
    expect(buildBBCode({ ...base, authors: ['benjlfbaby', ' Kesie ', ''] }).split('\n')[0]).toBe('[b]Nickname:[/b] benjlfbaby / Kesie');
  });

  it('proposta sigilosa: o aviso do tópico não leva o conteúdo', () => {
    const notice = buildBBCode({ ...base, confidential: true }, CONFIDENTIAL_NOTICE);
    expect(notice).toContain(`[b]Proposta:[/b] ${CONFIDENTIAL_NOTICE}`);
    expect(notice).not.toContain('soudado');
    expect(mpSubject('08')).toBe('[TRE] Ouvidoria - Ordem: 08');
  });

  it('completa a ordem com zeros pela largura usada no tópico', () => {
    expect(formatOrder(8, 2)).toBe('08');
    expect(formatOrder(154, 2)).toBe('154');
    expect(formatOrder(null, 2)).toBe('');
  });

  it('o post gerado é lido de volta pela página (ordem e campos)', () => {
    const html = buildBBCode(base).replace(/\[b\]/g, '<strong>').replace(/\[\/b\]/g, '</strong>').replace(/\n/g, '<br>');
    expect(parseLatestOrder(html)).toEqual({ latest: 8, width: 2 });
    expect(parseProposals(html)[0]).toMatchObject({ order: 8, orderText: '08', authors: 'SrgCleysson', type: 'Correção', status: 'pending' });
  });

  it('valida os campos obrigatórios e os destinatários da MP', () => {
    expect(proposalChecks(base, 0).every((c) => c.ok)).toBe(true);
    const bad = proposalChecks({ ...base, type: null, order: null, theme: 'curto', body: 'pouco', confidential: true }, 0);
    expect(bad.filter((c) => !c.ok).map((c) => c.id)).toEqual(['type', 'order', 'theme', 'body', 'delivery']);
    expect(proposalChecks({ ...base, confidential: true }, 3).every((c) => c.ok)).toBe(true);
  });
});

const TOPIC_HTML = `
  <div class="post"><h2>OUVIDORIA</h2><strong>Nickname:</strong> Visitante<br><strong>Ordem:</strong> Valor da última ordem acrescido de uma unidade.<br>
  <strong>Tipo de envio: </strong>( ) Projeto ( ) Sugestão<br>caso o último possua a ordem 01, o próximo será 02.
  <code>[b]Nickname:[/b] {USERNAME}<br>[b]Ordem:[/b] Valor da última ordem</code> título: [TRE] Ouvidoria - Ordem: "número da ordem"</div>
  <div class="post"><strong>Nickname:</strong> Lucas.TRE<br><strong>Ordem:</strong> 06<br><strong>Tipo de envio: </strong>(X) Projeto ( ) Sugestão<br>
  <strong>Tema: </strong>Simulado online<br><strong>Proposta:</strong> texto<br><br><strong>Veredito:</strong> Aguardando análise.</div>
  <div class="post"><strong>Nickname:</strong> Bia-RCC / Duda<br><strong>Ordem:</strong> 07<br><strong>Tipo de envio: </strong>( ) Projeto (X) Sugest&atilde;o<br>
  <strong>Tema: </strong>Reorganizar o CFS<br><strong>Proposta:</strong> texto<br><br><strong>Veredito:</strong> <span style="color:red">Reprovado.</span></div>
  <div class="post"><blockquote><strong>Nickname:</strong> Lucas.TRE<br><strong>Ordem:</strong> 06<br><strong>Tema: </strong>Simulado online<br>
  <strong>Veredito:</strong> Aguardando análise.</blockquote>Resposta: <strong>Veredito:</strong> Aprovado.</div>`;

describe('leitura do tópico', () => {
  it('ignora o modelo do primeiro post e pega a maior ordem com a largura', () => {
    expect(parseLatestOrder(TOPIC_HTML)).toEqual({ latest: 7, width: 2 });
    expect(parseLatestOrder('<div>Sem propostas ainda. Ordem: "número"</div>')).toBeNull();
  });

  it('lista as propostas com tipo, tema e veredito', () => {
    const list = parseProposals(TOPIC_HTML);
    expect(list.map((p) => p.order)).toEqual([7, 6]);
    expect(list[0]).toMatchObject({ authors: 'Bia-RCC / Duda', type: 'Sugestão', theme: 'Reorganizar o CFS', status: 'rejected' });
  });

  it('a citação com veredito na resposta da liderança vale mais que o original pendente', () => {
    const six = parseProposals(TOPIC_HTML).find((p) => p.order === 6)!;
    expect(six.status).toBe('approved');
    expect(six.type).toBe('Projeto');
  });

  it('classifica vereditos', () => {
    expect(verdictStatus('Aguardando análise.')).toBe('pending');
    expect(verdictStatus('APROVADO!')).toBe('approved');
    expect(verdictStatus('Reprovado: falta detalhe')).toBe('rejected');
    expect(verdictStatus('Em discussão no ministério')).toBe('other');
  });

  it('acha as páginas anteriores pela paginação', () => {
    const html = '<a href="/t500-tre-ouvidoria">1</a><a href="/t500p15-tre-ouvidoria">2</a><a href="/t999p45-x">x</a>';
    expect(previousPageOffsets(html, 500, 30)).toEqual([15, 0]);
    expect(offsetFromUrl('https://www.policiarcc.com/t500p30-tre-ouvidoria#9', 500)).toBe(30);
  });

  it('decodifica entidades comuns', () => {
    expect(decodeEntities('Sugest&atilde;o &amp; Corre&ccedil;&atilde;o &#58;')).toBe('Sugestão & Correção :');
  });
});

describe('planilha do Ministério', () => {
  it('lê nick e cargo, sem cabeçalho, vazios, nicks com espaço ou repetidos', () => {
    const csv = '"Nick","Cargo"\n"Ministro.TRE","Ministro"\n"","x"\n"nick com espaço",""\n"ministro.tre","dup"\n"Vice",""\n';
    expect(parseMinistry(csv)).toEqual([{ nick: 'Ministro.TRE', role: 'Ministro' }, { nick: 'Vice', role: undefined }]);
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
    expect(safeHref('/t500-tre-ouvidoria')).toBe('/t500-tre-ouvidoria');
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
