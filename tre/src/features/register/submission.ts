// Envio do registro de aplicação, fora do React: o estado sobrevive à troca de tela
// e a uma recarga da página (sessionStorage), para ninguém reenviar sem conferir.
// Mesmo fluxo e mesmas mensagens da central antiga:
//   contar linhas iguais -> enviar -> esperar a contagem subir.
import { useSyncExternalStore } from 'react';
import { countMatches, postApplication, waitForNewRow } from '../../services/applications';
import { markStale } from '../../services/cache';
import { validateSubmission, type ApplicationData, type StudentResult } from './rules';

export type SubmissionPhase = 'idle' | 'sending' | 'confirming' | 'uncertain' | 'done';

export interface SubmissionState {
  phase: SubmissionPhase;
  messages: string[];
  /** linhas iguais antes do envio (null = ainda não contou) */
  before: number | null;
  snapshot: { data: ApplicationData; results: StudentResult[]; at: number } | null;
}

const KEY = 'tre_submission';
const IDLE: SubmissionState = { phase: 'idle', messages: [], before: null, snapshot: null };

function load(): SubmissionState {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return IDLE;
    const s = JSON.parse(raw) as SubmissionState;
    // Recarregou no meio do envio: não dá para saber se chegou.
    if (s.phase === 'sending' || s.phase === 'confirming') {
      return s.before === null
        ? IDLE
        : { ...s, phase: 'uncertain', messages: ['A página foi recarregada durante o envio. Confira a planilha ou consulte novamente antes de reenviar.'] };
    }
    return s;
  } catch {
    return IDLE;
  }
}

let state: SubmissionState = load();
const listeners = new Set<() => void>();
const busy = (s: SubmissionState) => s.phase === 'sending' || s.phase === 'confirming';

function preventUnload(e: BeforeUnloadEvent) {
  e.preventDefault();
}

function set(next: Partial<SubmissionState>) {
  const wasBusy = busy(state);
  state = { ...state, ...next };
  try {
    if (state.phase === 'idle') sessionStorage.removeItem(KEY);
    else sessionStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* armazenamento indisponível */
  }
  if (busy(state) !== wasBusy) {
    if (busy(state)) window.addEventListener('beforeunload', preventUnload);
    else window.removeEventListener('beforeunload', preventUnload);
  }
  listeners.forEach((l) => l());
}

export const getSubmission = () => state;

export function useSubmission(): SubmissionState {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => state,
  );
}

function confirmed() {
  set({ phase: 'done', messages: [] });
  // Minhas aplicações, início e ranking passam a buscar de novo na próxima visita.
  markStale('records:');
  markStale('recent:');
  markStale('student:');
  markStale('ranking');
}

export async function submitApplication(data: ApplicationData, results: StudentResult[]): Promise<void> {
  if (state.phase !== 'idle') return;
  const errors = validateSubmission(data, results);
  if (errors.length) {
    set({ messages: errors });
    return;
  }
  set({ phase: 'sending', messages: [], before: null, snapshot: { data, results, at: Date.now() } });
  let counted = false;
  try {
    const before = await countMatches(data);
    counted = true;
    set({ before });
    await postApplication(data, results);
    set({ phase: 'confirming' });
    if (await waitForNewRow(data, before)) confirmed();
    else set({ phase: 'uncertain', messages: ['Envio realizado, mas a nova linha ainda não foi confirmada. Confira a planilha ou consulte novamente. Não reenvie sem verificar.'] });
  } catch {
    set(
      counted
        ? { phase: 'uncertain', messages: ['A resposta não pôde ser confirmada. O registro pode ter sido recebido: confira a planilha ou consulte novamente.'] }
        : { phase: 'idle', snapshot: null, messages: ['Não foi possível consultar a planilha antes do envio. Nenhum registro foi enviado. Tente novamente.'] },
    );
  }
}

export async function recheckSubmission(): Promise<void> {
  if (state.phase !== 'uncertain' || state.before === null || !state.snapshot) return;
  set({ phase: 'confirming', messages: [] });
  try {
    if (await waitForNewRow(state.snapshot.data, state.before)) confirmed();
    else set({ phase: 'uncertain', messages: ['O registro ainda não foi localizado. Confira a planilha antes de qualquer novo envio.'] });
  } catch {
    set({ phase: 'uncertain', messages: ['Não foi possível consultar a planilha. Tente consultar novamente.'] });
  }
}

/** Volta ao formulário (depois de concluir ou de conferir a planilha manualmente). */
export function clearSubmission() {
  if (busy(state)) return;
  set(IDLE);
}

export function clearMessages() {
  if (state.messages.length && state.phase === 'idle') set({ messages: [] });
}
