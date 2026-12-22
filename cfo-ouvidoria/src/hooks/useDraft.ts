import { useCallback, useEffect, useState } from 'react';
import { DRAFT_KEY } from '../config';
import type { ProposalType } from '../lib/proposal';

export interface Draft {
  type: ProposalType | null;
  coAuthors: string[];
  synthesis: string;
  explanation: string;
  sentToLeadership: boolean;
  /** número de ordem digitado à mão (null = automático) */
  manualOrder: number | null;
}

export const EMPTY_DRAFT: Draft = { type: null, coAuthors: [], synthesis: '', explanation: '', sentToLeadership: false, manualOrder: null };

const TYPES: ProposalType[] = ['Projeto', 'Sugestão', 'Correção'];

function load(): Draft {
  try {
    const raw = JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null') as Partial<Draft> | null;
    if (!raw || typeof raw !== 'object') return EMPTY_DRAFT;
    return {
      type: TYPES.includes(raw.type as ProposalType) ? (raw.type as ProposalType) : null,
      coAuthors: Array.isArray(raw.coAuthors) ? raw.coAuthors.filter((n): n is string => typeof n === 'string').slice(0, 5) : [],
      synthesis: typeof raw.synthesis === 'string' ? raw.synthesis : '',
      explanation: typeof raw.explanation === 'string' ? raw.explanation : '',
      sentToLeadership: raw.sentToLeadership === true,
      manualOrder: typeof raw.manualOrder === 'number' && raw.manualOrder > 0 ? raw.manualOrder : null,
    };
  } catch {
    return EMPTY_DRAFT;
  }
}

export const isEmptyDraft = (d: Draft) => !d.type && !d.coAuthors.length && !d.synthesis.trim() && !d.explanation.trim() && !d.sentToLeadership && d.manualOrder === null;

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
