import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import { CircleCheck, Info, TriangleAlert, X } from 'lucide-react';
import { cn } from '../lib/cn';

export type ToastType = 'success' | 'error' | 'info';
interface Toast {
  id: number;
  type: ToastType;
  title: string;
  message: string;
}

type ToastFn = (type: ToastType, title: string, message: string, durationMs?: number) => void;

const ToastContext = createContext<ToastFn>(() => {});
export const useToast = () => useContext(ToastContext);

const STYLES: Record<ToastType, { bar: string; icon: string; title: string }> = {
  success: { bar: 'bg-emerald-500', icon: 'text-emerald-500', title: 'text-emerald-700 dark:text-emerald-300' },
  error: { bar: 'bg-red-500', icon: 'text-red-500', title: 'text-red-700 dark:text-red-300' },
  info: { bar: 'bg-sky-500', icon: 'text-sky-500', title: 'text-sky-700 dark:text-sky-300' },
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextId = useRef(1);
  const remove = useCallback((id: number) => setToasts((t) => t.filter((x) => x.id !== id)), []);
  const push = useCallback<ToastFn>(
    (type, title, message, durationMs = 5000) => {
      const id = nextId.current++;
      setToasts((t) => [...t, { id, type, title, message }]);
      window.setTimeout(() => remove(id), durationMs);
    },
    [remove],
  );
  const value = useMemo(() => push, [push]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed top-20 right-4 z-[9999] flex w-full max-w-sm flex-col gap-3" aria-live="polite">
        {toasts.map((t) => {
          const s = STYLES[t.type];
          const Icon = t.type === 'success' ? CircleCheck : t.type === 'error' ? TriangleAlert : Info;
          return (
            <div key={t.id} className="pointer-events-auto relative flex animate-toast-in items-start gap-3 overflow-hidden rounded-2xl border border-line bg-card py-3.5 pr-3 pl-5 shadow-lift">
              <span className={cn('absolute inset-y-0 left-0 w-1', s.bar)} />
              <Icon className={cn('mt-0.5 size-5 shrink-0', s.icon)} />
              <div className="min-w-0 flex-1">
                <p className={cn('text-xs font-bold tracking-wider uppercase', s.title)}>{t.title}</p>
                <p className="mt-0.5 text-sm break-words text-ink-2">{t.message}</p>
              </div>
              <button onClick={() => remove(t.id)} className="rounded-lg p-1 text-ink-3 transition hover:bg-sunken hover:text-ink" aria-label="Fechar">
                <X className="size-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}
