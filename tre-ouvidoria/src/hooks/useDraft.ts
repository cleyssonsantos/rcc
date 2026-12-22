import { useCallback, useEffect, useState } from 'react';
import { DRAFT_KEY } from '../config';
import type { ProposalType } from '../lib/proposal';

export interface Draft {
  type: ProposalType | null;
  coAuthors: string[];
  theme: string;
  body: string;
  /** sigilosa: vai por MP ao Ministério dos Treinadores */
  confidential: boolean;
  /** número de ordem digitado à mão (null = automático) */
  manualOrder: number | null;
}

export const EMPTY_DRAFT: Draft = { type: null, coAuthors: [], theme: '', body: '', confidential: false, manualOrder: null };

const TYPES: ProposalType[] = ['Projeto', 'Sugestão', 'Correção'];

function load(): Draft {
  try {
    const raw = JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null') as Partial<Draft> | null;
    if (!raw || typeof raw !== 'object') return EMPTY_DRAFT;
    return {
      type: TYPES.includes(raw.type as ProposalType) ? (raw.type as ProposalType) : null,
      coAuthors: Array.isArray(raw.coAuthors) ? raw.coAuthors.filter((n): n is string => typeof n === 'string').slice(0, 5) : [],
      theme: typeof raw.theme === 'string' ? raw.theme : '',
      body: typeof raw.body === 'string' ? raw.body : '',
      confidential: raw.confidential === true,
      manualOrder: typeof raw.manualOrder === 'number' && raw.manualOrder > 0 ? raw.manualOrder : null,
    };
  } catch {
    return EMPTY_DRAFT;
  }
}

export const isEmptyDraft = (d: Draft) => !d.type && !d.coAuthors.length && !d.theme.trim() && !d.body.trim() && !d.confidential && d.manualOrder === null;

/** Rascunho salvo automaticamente no navegador (sobrevive a recarregar a página). */
export function useDraft() {
  const [draft, setDraft] = useState<Draft>(load);
  const [restored] = useState(() => !isEmptyDraft(draft));
  useEffect(() => {
    const id = window.setTimeout(() => {
      try {
        if (isEmptyDraft(draft)) localStorage.removeItem(DRAFT_KEY);
        else localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
      } catch {
        /* armazenamento indisponível */
      }
    }, 300);
    return () => window.clearTimeout(id);
  }, [draft]);
  const update = useCallback(<K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((d) => ({ ...d, [key]: value })), []);
  const reset = useCallback(() => {
    setDraft(EMPTY_DRAFT);
    try {
      localStorage.removeItem(DRAFT_KEY);
    } catch {
      /* ignore */
    }
  }, []);
  return { draft, update, reset, restored };
}
