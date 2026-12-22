import { memo, useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import { ChevronRight, EyeOff, ImageOff } from 'lucide-react';
import { parseBBCode, plainText, safeColor, safeFont, safeHref, safeImage, safeSize, type BBNode } from '../lib/bbcode';

/** Texto com quebras de linha do jeito que o fórum mostra (\n vira <br>). */
function Lines({ text }: { text: string }) {
  const parts = text.split('\n');
  return (
    <>
      {parts.map((p, i) => (
        <span key={i}>
          {i > 0 && <br />}
          {p}
        </span>
      ))}
    </>
  );
}

const STRUCTURAL = new Set(['list', 'table', 'tr']);

function ImageNode({ src }: { src: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md border border-dashed border-line-strong px-2 py-1 text-xs text-ink-3">
        <ImageOff className="size-3.5" /> imagem não carregou
      </span>
    );
  }
  return <img src={src} alt="" loading="lazy" className="inline-block max-w-full align-middle" onError={() => setFailed(true)} />;
}

function Spoiler({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <details className="group my-2 overflow-hidden rounded-lg border border-line bg-sunken">
      <summary className="flex cursor-pointer list-none items-center gap-1.5 px-3 py-2 text-xs font-bold tracking-wide text-ink-2 uppercase select-none">
        <ChevronRight className="size-3.5 transition group-open:rotate-90" />
        {title || 'Spoiler'}
      </summary>
      <div className="border-t border-line px-3 py-2">{children}</div>
    </details>
  );
}

function renderList(children: BBNode[], ordered: boolean, key: number, depth: number) {
  const items: BBNode[][] = [];
  for (const child of children) {
    if (child.type === 'tag' && child.name === '*') items.push([]);
    else if (items.length) items[items.length - 1].push(child);
    else if (child.type === 'text' && !child.text.trim()) continue;
    else items.push([child]);
  }
  const Tag = ordered ? 'ol' : 'ul';
  return (
    <Tag key={key} className={ordered ? 'my-1 list-decimal pl-6' : 'my-1 list-disc pl-6'}>
      {items.map((item, i) => {
        // tira a quebra de linha logo depois do [*] e antes do próximo
        const trimmed = item.map((n, j): BBNode => {
          if (n.type !== 'text') return n;
          let text = n.text;
          if (j === 0) text = text.replace(/^\n+/, '');
          if (j === item.length - 1) text = text.replace(/\n+$/, '');
          return { type: 'text', text };
        });
        return <li key={i}>{renderNodes(trimmed, depth + 1)}</li>;
      })}
    </Tag>
  );
}

function renderNode(node: BBNode, key: number, depth: number, parent?: string): ReactNode {
  if (node.type === 'text') {
    if (parent && STRUCTURAL.has(parent) && !node.text.trim()) return null;
    return <Lines key={key} text={node.text} />;
  }
  if (depth > 40) return <Lines key={key} text={plainText(node.children)} />;
  const kids = () => renderNodes(node.children, depth + 1, node.name);

  switch (node.name) {
    case 'b':
      return <strong key={key}>{kids()}</strong>;
    case 'i':
      return <em key={key}>{kids()}</em>;
    case 'u':
      return <u key={key}>{kids()}</u>;
    case 's':
    case 'strike':
      return <s key={key}>{kids()}</s>;
    case 'sub':
      return <sub key={key}>{kids()}</sub>;
    case 'sup':
      return <sup key={key}>{kids()}</sup>;
    case 'left':
    case 'center':
    case 'right':
    case 'justify':
      return (
        <div key={key} style={{ textAlign: node.name }}>
          {kids()}
        </div>
      );
    case 'quote':
      return (
        <blockquote key={key} className="my-2 rounded-r-lg border-l-4 border-brand-500 bg-brand-50/60 px-3 py-2 dark:bg-brand-900/20">
          {node.attr && <cite className="mb-1 block text-[11px] font-bold tracking-wide text-brand-700 not-italic dark:text-brand-300">{node.attr} escreveu:</cite>}
          {kids()}
        </blockquote>
      );
    case 'code':
      return (
        <pre key={key} className="my-2 overflow-x-auto rounded-lg border border-line bg-carbon-900 px-3 py-2 font-mono text-xs leading-relaxed whitespace-pre-wrap text-emerald-100">
          {plainText(node.children).replace(/^\n/, '')}
        </pre>
      );
    case 'spoiler':
      return (
        <Spoiler key={key} title={node.attr}>
          {kids()}
        </Spoiler>
      );
    case 'hide':
      return (
        <div key={key} className="my-2 rounded-lg border border-dashed border-gold-500/60 bg-gold-400/10 px-3 py-2">
          <p className="mb-1 flex items-center gap-1.5 text-[11px] font-bold tracking-wide text-gold-600 uppercase dark:text-gold-300">
            <EyeOff className="size-3.5" /> Conteúdo oculto (aparece para quem responder)
          </p>
          {kids()}
        </div>
      );
    case 'url': {
      const href = safeHref(node.attr ?? plainText(node.children));
      if (!href) return <span key={key}>{kids()}</span>;
      return (
        <a key={key} href={href} target="_blank" rel="noopener noreferrer" className="font-medium text-brand-700 underline decoration-brand-300 underline-offset-2 hover:text-brand-600 dark:text-brand-300">
          {kids()}
        </a>
      );
    }
    case 'img': {
      const src = safeImage(plainText(node.children));
      return src ? <ImageNode key={key} src={src} /> : <Lines key={key} text={`[img]${plainText(node.children)}[/img]`} />;
    }
    case 'size': {
      const size = safeSize(node.attr);
      return (
        <span key={key} style={size ? { fontSize: size, lineHeight: 1.35 } : undefined}>
          {kids()}
        </span>
      );
    }
    case 'color': {
      const color = safeColor(node.attr);
      return (
        <span key={key} style={color ? { color } : undefined}>
          {kids()}
        </span>
      );
    }
    case 'font': {
      const font = safeFont(node.attr);
      const style: CSSProperties | undefined = font ? { fontFamily: `"${font}", sans-serif` } : undefined;
      return (
        <span key={key} style={style}>
          {kids()}
        </span>
      );
    }
    case 'list':
      return renderList(node.children, node.attr !== undefined && node.attr !== '', key, depth);
    case '*':
      return <span key={key}>• </span>;
    case 'hr':
      return <hr key={key} className="my-3 border-line" />;
    case 'table':
      return (
        <div key={key} className="my-2 overflow-x-auto">
          <table className="border-collapse text-left">
            <tbody>{kids()}</tbody>
          </table>
        </div>
      );
    case 'tr':
      return <tr key={key}>{kids()}</tr>;
    case 'td':
      return (
        <td key={key} className="border border-line px-2 py-1 align-top">
          {kids()}
        </td>
      );
    default:
      return <Lines key={key} text={plainText(node.children)} />;
  }
}

function renderNodes(nodes: BBNode[], depth = 0, parent?: string): ReactNode[] {
  return nodes.map((n, i) => renderNode(n, i, depth, parent));
}

/** Mostra BBCode como o fórum mostraria. */
export const BBCodeView = memo(function BBCodeView({ source, className }: { source: string; className?: string }) {
  const tree = useMemo(() => parseBBCode(source), [source]);
  return <div className={className}>{renderNodes(tree)}</div>;
});
