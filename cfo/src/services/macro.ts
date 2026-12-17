import { MACRO_URL } from '../config';

/** Grava linhas na planilha de histórico via Apps Script (uma linha por aluno). */
export async function postToSheet(data: Record<string, string>[]): Promise<true> {
  try {
    const response = await fetch(MACRO_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'append_row', gid: '0', data }),
    });
    if (!response.ok) throw new Error(`Erro ao enviar dados para a planilha: ${response.status}`);
    return true;
  } catch (error) {
    console.error('Erro ao postar na planilha:', error);
    throw error;
  }
}
