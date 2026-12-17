// Verificação da atividade de BBCode (Administração e Tecnologia do Fórum).
import { joinPt } from '../../lib/text';

export interface TagRule {
  key: string;
  name: string;
  hint: string;
  check: (text: string) => boolean;
}

export const REQUIRED_TAGS: readonly TagRule[] = [
  { key: 'b', name: 'Negrito', hint: '[b]…[/b]', check: (t) => t.toLowerCase().includes('[/b]') },
  { key: 'i', name: 'Itálico', hint: '[i]…[/i]', check: (t) => t.toLowerCase().includes('[/i]') },
  { key: 'u', name: 'Sublinhado', hint: '[u]…[/u]', check: (t) => t.toLowerCase().includes('[/u]') },
  { key: 'strike', name: 'Riscado', hint: '[strike]…[/strike]', check: (t) => t.toLowerCase().includes('[/strike]') },
  { key: 'spoiler', name: 'Spoiler', hint: '[spoiler]…[/spoiler]', check: (t) => t.toLowerCase().includes('[/spoiler]') },
  { key: 'table', name: 'Tabela', hint: '[table]…[/table]', check: (t) => t.toLowerCase().includes('[/table]') },
  { key: 'img', name: 'Imagem', hint: '[img]…', check: (t) => /\[img/i.test(t) },
  { key: 'font', name: 'Fonte', hint: '[font=…]…[/font]', check: (t) => t.toLowerCase().includes('[/font]') },
  { key: 'url', name: 'Link/URL', hint: '[url=…]', check: (t) => t.toLowerCase().includes('[url=') },
  { key: 'size', name: 'Tamanho', hint: '[size=…]', check: (t) => t.toLowerCase().includes('[size=') },
  { key: 'color', name: 'Cor', hint: '[color=…]', check: (t) => t.toLowerCase().includes('[color=') },
];

export function findMissingTags(text: string): string[] {
  return REQUIRED_TAGS.filter((tag) => !tag.check(text)).map((t) => t.name);
}

/** Texto do {MOTIVOS} na MP. */
export function mpMotives(approved: boolean, missing: string[]): string {
  if (approved) return 'Cumpriu os requisitos.';
  if (missing.length === 0) return 'Erro desconhecido.';
  return `Faltou o uso de ${joinPt(missing)}.`;
}

/** Observação que vai pré-preenchida no Formulário de Postagem. */
export function reportReasons(approved: boolean, missing: string[]): string {
  if (approved || missing.length === 0) return '';
  return `Faltou utilizar: ${joinPt(missing)}.`;
}

/** Motivo da postagem no tópico do fórum. */
export function forumMotive(approved: boolean, missing: string[]): string {
  if (approved) return 'Cumpriu os requisitos.';
  if (missing.length === 0) return 'Não cumpriu os requisitos.';
  return `Não cumpriu os requisitos, uma vez que não inseriu o(a): ${joinPt(missing.map((n) => n.toLowerCase()))}.`;
}
