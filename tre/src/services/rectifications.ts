// Solicitações de retificação (planilha de retificações, aba "Respostas").
import { RECTIFICATION_MACRO_URL, SHEETS } from '../config';
import { buildRectificationPayload, countRectificationMatches, validateRectification, type RectificationData } from '../features/rectification/rules';
import { rowsByNick } from './gviz';

const count = async (d: RectificationData) => countRectificationMatches(await rowsByNick(SHEETS.rectifications, 'A,B,C,D,E,F', 'B', d.applicator), d);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Envia e confirma na planilha. Lança erro com a mensagem para o treinador. */
export async function submitRectification(d: RectificationData): Promise<void> {
  const errors = validateRectification(d);
  if (errors.length) throw new Error(errors.join('\n'));
  let before: number;
  try {
    before = await count(d);
  } catch {
    throw new Error('Não foi possível consultar a planilha antes do envio. Nenhuma solicitação foi enviada. Tente novamente.');
  }
  try {
    await fetch(RECTIFICATION_MACRO_URL, {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(buildRectificationPayload(d)),
      signal: AbortSignal.timeout(60_000),
    });
  } catch {
    throw new Error('Não foi possível enviar a solicitação. Confira a planilha de retificações antes de reenviar.');
  }
  try {
    await sleep(1500);
    for (let i = 0; i < 10; i++) {
      if ((await count(d)) > before) return;
      if (i < 9) await sleep(2500);
    }
  } catch {
    throw new Error('A solicitação foi enviada, mas não foi possível consultar a confirmação. Confira a planilha de retificações antes de reenviar.');
  }
  throw new Error('A solicitação foi enviada, mas ainda não apareceu na planilha. Confira a planilha de retificações antes de reenviar.');
}
