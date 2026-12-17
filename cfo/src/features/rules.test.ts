import { describe, expect, it } from 'vitest';
import { findMissingTags, forumMotive, mpMotives, reportReasons } from './correction/rules';
import { buildSheetPayload, isValidScore, studentsWithoutActivity } from './report/payload';
import { activityResultMessage, forumActivityReport, unsatisfactoryActivityMessage } from '../templates';
import { CLASS_TYPES_FEEDBACK } from '../config';

const FULL = '[b]x[/b][i]x[/i][u]x[/u][strike]x[/strike][spoiler]x[/spoiler][table][/table][img]a[/img][font=A]x[/font][url=a]x[/url][size=2]x[/size][color=red]x[/color]';

describe('correção', () => {
  it('atividade completa passa', () => {
    expect(findMissingTags(FULL)).toEqual([]);
    expect(findMissingTags(FULL.replace('[img]', '[IMG(25px)]'))).toEqual([]);
  });
  it('lista o que falta na ordem das regras', () => {
    expect(findMissingTags('[b]x[/b]')).toEqual(['Itálico', 'Sublinhado', 'Riscado', 'Spoiler', 'Tabela', 'Imagem', 'Fonte', 'Link/URL', 'Tamanho', 'Cor']);
  });
  it('textos de motivo idênticos ao painel antigo', () => {
    expect(mpMotives(true, [])).toBe('Cumpriu os requisitos.');
    expect(mpMotives(false, [])).toBe('Erro desconhecido.');
    expect(mpMotives(false, ['Cor'])).toBe('Faltou o uso de Cor.');
    expect(mpMotives(false, ['Cor', 'Fonte', 'Tabela'])).toBe('Faltou o uso de Cor, Fonte e Tabela.');
    expect(reportReasons(false, ['Cor', 'Fonte'])).toBe('Faltou utilizar: Cor e Fonte.');
    expect(reportReasons(true, ['Cor'])).toBe('');
    expect(forumMotive(false, ['Link/URL', 'Cor'])).toBe('Não cumpriu os requisitos, uma vez que não inseriu o(a): link/url e cor.');
    expect(forumMotive(false, [])).toBe('Não cumpriu os requisitos.');
    expect(forumMotive(true, ['x'])).toBe('Cumpriu os requisitos.');
  });
  it('MP com {MOTIVOS} e relatório do fórum', () => {
    const msg = activityResultMessage(false, 'Faltou o uso de Cor.');
    expect(msg).toContain('Faltou o uso de Cor.');
    expect(msg).not.toContain('{MOTIVOS}');
    expect(msg).toContain('REPROVAÇÃO');
    expect(activityResultMessage(true, 'ok')).toContain('APROVAÇÃO');
    expect(unsatisfactoryActivityMessage()).toContain('você não enviou a atividade');
    expect(forumActivityReport({ professor: 'P', student: 'A', approved: true, motive: 'Cumpriu os requisitos.', bbcode: '[b]x[/b]' })).toBe(
      `[font=Poppins][center][color=#528c16][b]RESULTADO DA ATIVIDADE[/b][/color][/center]

[color=#528c16][b]Professor(a):[/b][/color] P
[color=#528c16][b]Aluno(a):[/b][/color] A
[color=#528c16][b]Veredito:[/b][/color] Aprovado
[color=#528c16][b]Motivo(s):[/b][/color] Cumpriu os requisitos.
[color=#528c16][b]Spoiler:[/b][/color]
[spoiler="Atividade"][b]x[/b][/spoiler][/font]`,
    );
  });
});

describe('formulário de postagem', () => {
  const now = new Date('2026-03-13T18:05:09Z');
  it('aula comum', () => {
    const p = buildSheetPayload({
      students: ['A', 'B'],
      verdicts: { B: 'Reprovado' },
      scores: { A: '5' },
      comments: { B: 'faltou' },
      isAdminActivity: false,
      type: CLASS_TYPES_FEEDBACK[1],
      professor: 'Prof',
      startTime: '2026-03-13T14:30',
      now,
    });
    expect(p).toEqual([
      { 'Carimbo de data/hora': '13/03/2026 15:05:09', 'Início': '13/03/2026 14:30', 'Aula aplicada': 'Ciências Militares', 'Tipo': 'Aula', 'Professor(a)': 'Prof', 'Aluno(a)': 'A', 'Envio da atividade': ' ', 'Comentários/Observações': '', 'Status': 'Aprovado', 'Pontuação': '5' },
      { 'Carimbo de data/hora': '13/03/2026 15:05:09', 'Início': '13/03/2026 14:30', 'Aula aplicada': 'Ciências Militares', 'Tipo': 'Aula', 'Professor(a)': 'Prof', 'Aluno(a)': 'B', 'Envio da atividade': ' ', 'Comentários/Observações': 'faltou', 'Status': 'Reprovado', 'Pontuação': '0' },
    ]);
  });
  it('atividade de ADM', () => {
    const p = buildSheetPayload({
      students: ['A', 'B'],
      verdicts: { B: 'Reprovado' },
      scores: { B: 'Não' },
      comments: {},
      isAdminActivity: true,
      type: CLASS_TYPES_FEEDBACK[0],
      professor: 'Prof',
      startTime: '2026-03-13T14:30',
      now,
    });
    expect(p.map((r) => [r['Início'], r['Tipo'], r['Envio da atividade'], r['Status'], r['Pontuação']])).toEqual([
      ['-', 'Atividade', 'Sim', 'Aprovado na Atividade', ''],
      ['-', 'Atividade', 'Não', 'Reprovado na Atividade', ''],
    ]);
    expect(studentsWithoutActivity(['A', 'B'], { B: 'Não' })).toEqual(['B']);
  });
  it('validação da nota', () => {
    expect(isValidScore('', 5)).toBe(true);
    expect(isValidScore('5', 5)).toBe(true);
    expect(isValidScore('6', 5)).toBe(false);
    expect(isValidScore('2.5', 5)).toBe(false);
  });
});
