// Converte os roteiros (cas.json / cfs.json, no formato da central antiga) para
// os blocos que o player desenha. Formato original de cada item:
//   instrucoes  -> "Orientações iniciais" (HTML, fica no topo)
//   titulo      -> título de seção (clicável)
//   texto       -> fala do treinador (clicável, copia o texto)
//   descricao   -> "➜ …" orientação · "R: …" resposta · span invisível = espaço
//   spoiler     -> bloco recolhível com `conteudo`
//   postagem    -> botões em `links` (fórum, System…)
import type { Block, ScriptLink } from '../lib/blocks';
import type { CourseId } from '../config';

export interface RawItem {
  tipo: string;
  texto?: string;
  conteudo?: RawItem[];
  links?: { texto: string; url: string; icone?: string }[];
}

export interface Script {
  /** HTML das orientações iniciais (conteúdo do próprio repositório) */
  instructions: string;
  blocks: Block[];
}

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

/** HTML -> texto puro (o mesmo que a central antiga copiava). */
export function htmlToText(html: string | undefined): string {
  return (html || '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]*>/g, '')
    .replace(/&(#\d+|#x[\da-f]+|[a-z]+);/gi, (m, e: string) => {
      if (e[0] === '#') {
        const code = e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
        return Number.isFinite(code) ? String.fromCodePoint(code) : m;
      }
      return ENTITIES[e.toLowerCase()] ?? m;
    })
    .replace(/[ \t]+/g, ' ')
    .trim();
}

const isSpacer = (html: string | undefined) => /font-size:\s*0px/i.test(html || '');

const LINK_ICON = (icon: string | undefined): ScriptLink['icon'] => {
  if (!icon) return 'link';
  if (icon.includes('pencil')) return 'post';
  if (icon.includes('laptop')) return 'system';
  if (icon.includes('check')) return 'check';
  return 'link';
};

export function convertItems(items: RawItem[], prefix = 'b'): Block[] {
  const out: Block[] = [];
  items.forEach((item, i) => {
    const id = `${prefix}${i}`;
    switch (item.tipo) {
      case 'instrucoes':
        return; // vai para Script.instructions
      case 'titulo':
        out.push({ id, tag: 'title', text: htmlToText(item.texto) });
        return;
      case 'texto':
        out.push({ id, tag: 'line', text: htmlToText(item.texto) });
        return;
      case 'spoiler':
        out.push({ id, tag: 'group', text: htmlToText(item.texto).replace(/:\s*$/, ''), children: convertItems(item.conteudo ?? [], `${id}_`) });
        return;
      case 'postagem':
        out.push({ id, tag: 'links', text: '', links: (item.links ?? []).map((l) => ({ label: l.texto, url: l.url, icon: LINK_ICON(l.icone) })) });
        return;
      case 'descricao':
      default: {
        if (isSpacer(item.texto)) {
          out.push({ id, tag: 'br', text: '' });
          return;
        }
        const text = htmlToText(item.texto);
        if (!text) return;
        const answer = text.match(/^R:\s*(.*)$/s);
        if (answer) {
          out.push({ id, tag: 'answer', text: answer[1] });
          return;
        }
        const prev = out[out.length - 1];
        // continuação de uma resposta que ocupa mais de uma linha
        if (prev?.tag === 'answer' && !text.startsWith('➜')) {
          prev.text = `${prev.text} ${text}`;
          return;
        }
        out.push({ id, tag: 'note', text: text.replace(/^➜\s*/, '') });
      }
    }
  });
  return out;
}

export function buildScript(items: RawItem[]): Script {
  const instructions = items.find((i) => i.tipo === 'instrucoes')?.texto ?? '';
  return { instructions, blocks: convertItems(items) };
}

/** Os roteiros ficam num chunk separado: só baixam quando o treinador abre uma aula. */
export async function loadScript(course: CourseId): Promise<Script> {
  const raw = course === 'CAS' ? (await import('./cas.json')).default : (await import('./cfs.json')).default;
  return buildScript(raw as RawItem[]);
}
