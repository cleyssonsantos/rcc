import { describe, expect, it } from 'vitest';
import { findAuthorizedUser, rowsToHistory, rowsToNotice, rowsToRanking, rowsToSlides } from './sheets';
import { parseForumUsername } from './forum';
import { decodeFields, toAttendance, attendanceTone, evaluationTone } from './firestore';

describe('autorização', () => {
  const rows = [['Cargo', 'Nick', 'Órgão', 'Especial'], ['Professor', 'Foo'], ['Instrutor', 'Bar', 'Corregedoria', ',Raity'], ['X', 'Y', '', 'Zed']];
  it('casa coluna B (cargo A) sem diferenciar maiúsculas', () => {
    expect(findAuthorizedUser(rows, ' foo ')).toEqual({ nickname: 'Foo', role: 'Professor' });
  });
  it('casa coluna D (cargo C, com padrão)', () => {
    expect(findAuthorizedUser(rows, ',raity')).toEqual({ nickname: ',Raity', role: 'Corregedoria' });
    expect(findAuthorizedUser(rows, 'zed')).toEqual({ nickname: 'Zed', role: 'Membro Especial' });
  });
  it('não autorizado', () => {
    expect(findAuthorizedUser(rows, 'ninguem')).toBeNull();
  });
});

describe('planilhas', () => {
  it('histórico: colunas A,B,C(+D p/ ADM),E,F,I e ignora sem aula', () => {
    const h = rowsToHistory([
      ['cab'],
      ['13/03/2026 15:00:00', '13/03/2026 14:00', 'Administração e Tecnologia do Fórum', 'Atividade', 'Prof', 'Aluno', '', '', 'Aprovado na Atividade'],
      ['13/03/2026 16:00:00', '-', 'Ciências Militares', 'Aula', 'Prof2', 'Aluno2', '', '', 'Reprovado'],
      ['x', 'y', ''],
    ]);
    expect(h).toEqual([
      { endTime: '13/03/2026 15:00:00', startTime: '13/03/2026 14:00', className: 'Administração e Tecnologia do Fórum - Atividade', professor: 'Prof', students: 'Aluno', verdict: 'Aprovado na Atividade' },
      { endTime: '13/03/2026 16:00:00', startTime: '-', className: 'Ciências Militares', professor: 'Prof2', students: 'Aluno2', verdict: 'Reprovado' },
    ]);
  });
  it('ranking A1:G', () => {
    expect(rowsToRanking([['1', '2', '3', '4', '5', '6', '7', '8'], ['a', 'b']])).toEqual({ headers: ['1', '2', '3', '4', '5', '6', '7'], data: [['a', 'b']] });
  });
  it('avisos (linha 2) e slides (URLs na coluna A)', () => {
    expect(rowsToNotice([['t', 'm'], ['Título', 'Msg']])).toEqual({ title: 'Título', message: 'Msg' });
    expect(rowsToNotice([['t']])).toEqual({ title: 'Sem avisos', message: '' });
    expect(rowsToSlides([['https://a.png'], ['texto'], ['']])).toEqual(['https://a.png']);
  });
});

describe('fórum', () => {
  it('lê o nick logado do HTML', () => {
    expect(parseForumUsername('<script>_userdata["username"] = ",Raity";</script>')).toBe(',Raity');
    expect(parseForumUsername('<html></html>')).toBeNull();
  });
});

describe('firestore', () => {
  it('decodifica tipos do REST', () => {
    const f = decodeFields({
      class: { stringValue: 'Carreira Militar' },
      classDate: { timestampValue: '2026-03-13T18:00:00Z' },
      n: { integerValue: '3' },
      tags: { arrayValue: { values: [{ stringValue: 'a' }] } },
      m: { mapValue: { fields: { ok: { booleanValue: true } } } },
      z: { nullValue: null },
    });
    expect(f.class).toBe('Carreira Militar');
    expect((f.classDate as Date).toISOString()).toBe('2026-03-13T18:00:00.000Z');
    expect(f.n).toBe(3);
    expect(f.tags).toEqual(['a']);
    expect(f.m).toEqual({ ok: true });
    expect(f.z).toBeNull();
  });
  it('mapeia presença e tons', () => {
    expect(toAttendance({ class: 'X', date: '01/01/2026 10:00', professor: 'P', type: ' Aula ', status: ' Aprovado ' })).toEqual({
      className: 'X', date: '01/01/2026 10:00', professor: 'P', type: 'Aula', status: 'Aprovado', comments: '',
    });
    expect(attendanceTone('Reprovado')).toBe('failed');
    expect(attendanceTone('Aprovado na Atividade')).toBe('approved');
    expect(attendanceTone('')).toBe('none');
    expect(evaluationTone('aprovado')).toBe('approved');
    expect(evaluationTone('outro')).toBe('unknown');
  });
});
