import { memo } from 'react';
import { tokenizeRich } from '../lib/bbcode';

/** Renderiza o "HTML" simples gerado pelo BBCode (b, i, u, color, a, br) com segurança. */
export const RichText = memo(function RichText({ text, className }: { text: string | undefined; className?: string }) {
  if (!text) return null;
  return (
    <span className={className} data-rich>
      {tokenizeRich(text).map((t, i) => {
        if (t.kind === 'br') return <br key={i} />;
        if (t.href) {
          return (
            <a
              key={i}
              href={t.href}
              target={t.target}
              rel={t.target === '_blank' ? 'noreferrer' : undefined}
              style={{ ...t.style, textDecoration: 'underline' }}
              className="text-sky-700 underline-offset-2 transition hover:opacity-80 dark:text-sky-400"
              onClick={(e) => e.stopPropagation()}
            >
              {t.text}
            </a>
          );
        }
        return (
          <span key={i} style={t.style}>
            {t.text}
          </span>
        );
      })}
    </span>
  );
});
