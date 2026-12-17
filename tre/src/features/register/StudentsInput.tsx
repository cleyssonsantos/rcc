import { useRef, useState, type ClipboardEvent, type KeyboardEvent } from 'react';
import { History, Plus, X } from 'lucide-react';
import { MAX_STUDENTS } from '../../config';
import { cn } from '../../lib/cn';
import { splitNicks } from '../../lib/text';
import { Avatar } from '../../components/ui/primitives';

/** Alunos como "chips": Enter ou "/" adiciona, Backspace no campo vazio remove o último. */
export function StudentsInput({
  students,
  onChange,
  onHistory,
  disabled,
  invalid,
}: {
  students: string[];
  onChange: (list: string[]) => void;
  onHistory: (nick: string) => void;
  disabled?: boolean;
  invalid?: boolean;
}) {
  const [text, setText] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const full = students.length >= MAX_STUDENTS;

  const add = (raw: string) => {
    const incoming = splitNicks(raw);
    if (!incoming.length) return;
    const next = [...students];
    for (const nick of incoming) {
      if (next.length >= MAX_STUDENTS) break;
      if (!next.some((n) => n.toLowerCase() === nick.toLowerCase())) next.push(nick);
    }
    onChange(next);
    setText('');
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === '/') {
      e.preventDefault();
      add(text);
    } else if (e.key === 'Backspace' && !text && students.length) {
      onChange(students.slice(0, -1));
    }
  };

  const onPaste = (e: ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData('text');
    if (pasted.includes('/')) {
      e.preventDefault();
      add(`${text}/${pasted}`);
    }
  };

  return (
    <div
      onClick={() => inputRef.current?.focus()}
      className={cn(
        'flex min-h-11 flex-wrap items-center gap-2 rounded-xl border bg-sunken p-1.5 transition focus-within:border-brand-500 focus-within:bg-card focus-within:ring-4 focus-within:ring-brand-500/15',
        invalid ? 'border-red-400 dark:border-red-700' : 'border-line',
        disabled && 'opacity-60',
      )}
    >
      {students.map((nick) => (
        <span key={nick.toLowerCase()} className="flex items-center gap-1.5 rounded-lg border border-line bg-card py-1 pr-1 pl-1 text-sm font-semibold text-ink shadow-sm">
          <Avatar nick={nick} size={26} className="rounded-md" />
          <span className="max-w-[140px] truncate">{nick}</span>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onHistory(nick);
            }}
            className="grid size-6 place-items-center rounded-md text-ink-3 hover:bg-sunken hover:text-brand-700 dark:hover:text-brand-400"
            title={`Ver treinamentos de ${nick}`}
            aria-label={`Ver treinamentos de ${nick}`}
          >
            <History className="size-3.5" />
          </button>
          <button
            type="button"
            disabled={disabled}
            onClick={(e) => {
              e.stopPropagation();
              onChange(students.filter((n) => n !== nick));
            }}
            className="grid size-6 place-items-center rounded-md text-ink-3 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-900/30"
            aria-label={`Remover ${nick}`}
          >
            <X className="size-3.5" />
          </button>
        </span>
      ))}
      {!full && (
        <div className="flex min-w-[160px] flex-1 items-center gap-1">
          <input
            ref={inputRef}
            id="students"
            value={text}
            disabled={disabled}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={onKeyDown}
            onPaste={onPaste}
            onBlur={() => add(text)}
            placeholder={students.length ? 'Outro aluno…' : 'Nick do aluno e Enter'}
            autoComplete="off"
            spellCheck={false}
            className="h-8 w-full bg-transparent px-2 text-sm text-ink outline-none placeholder:text-ink-3/70"
          />
          {text.trim() && (
            <button type="button" onClick={() => add(text)} className="grid size-8 shrink-0 place-items-center rounded-lg bg-brand-700 text-white hover:bg-brand-800" aria-label="Adicionar aluno">
              <Plus className="size-4" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
