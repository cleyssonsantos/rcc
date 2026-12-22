// Painel flutuante (só em dev/demonstração) com o que SERIA publicado no tópico.
import { useEffect, useState, useSyncExternalStore } from 'react';
import { Copy, Inbox, Trash2, X } from 'lucide-react';
import { copyText } from '../lib/clipboard';
import { BBCodeView } from '../components/BBCodeView';
import { clearOutbox, getOutbox, IS_DEMO, OUTBOX_EVENT } from './devShim';

const subscribe = (cb: () => void) => {
  window.addEventListener(OUTBOX_EVENT, cb);
  return () => window.removeEventListener(OUTBOX_EVENT, cb);
};
let snapshot = { count: -1, items: getOutbox().slice() };
const getSnapshot = () => {
  const items = getOutbox();
  if (items.length !== snapshot.count) snapshot = { count: items.length, items: items.slice() };
  return snapshot.items;
};

export default function DevOutbox() {
  const items = useSyncExternalStore(subscribe, getSnapshot);
  const [open, setOpen] = useState(false);
  const [raw, setRaw] = useState(false);
  const label = IS_DEMO ? 'Prévia de envios' : 'Dev Outbox';

  useEffect(() => {
    const show = () => setOpen(true);
    window.addEventListener('cfo-ouvidoria:open-outbox', show);
    return () => window.removeEventListener('cfo-ouvidoria:open-outbox', show);
  }, []);

  return (
    <div className="font-sans">
      {open && (
        <div className="fixed top-16 right-11 z-[10000] flex max-h-[calc(100vh-5rem)] w-[min(560px,calc(100vw-3.5rem))] flex-col overflow-hidden rounded-2xl border border-gold-400/40 bg-olive-950 text-white shadow-2xl">
          <div className="flex items-center gap-2 border-b border-white/10 px-4 py-3">
            <Inbox className="size-4 text-gold-400" />
            <p className="flex-1 text-sm font-semibold">{IS_DEMO ? 'Demonstração: nada é publicado de verdade' : 'Dev Outbox (nada sai daqui)'}</p>
            <button onClick={() => setRaw((r) => !r)} className="rounded-lg px-2 py-1 text-[11px] font-semibold text-white/60 hover:bg-white/10 hover:text-white">
              {raw ? 'Ver visual' : 'Ver BBCode'}
            </button>
            <button onClick={clearOutbox} className="rounded-lg p-1.5 text-white/60 hover:bg-white/10 hover:text-white" title="Limpar">
              <Trash2 className="size-4" />
            </button>
            <button onClick={() => setOpen(false)} className="rounded-lg p-1.5 text-white/60 hover:bg-white/10 hover:text-white" title="Fechar">
              <X className="size-4" />
            </button>
          </div>
          <div className="flex-1 space-y-3 overflow-y-auto p-3">
            {items.length === 0 && (
              <p className="px-4 py-8 text-center text-xs leading-relaxed text-white/40">
                {IS_DEMO ? 'Quando você enviar uma proposta, o post exato que iria para o tópico da ouvidoria aparece aqui.' : 'Nenhum envio interceptado ainda.'}
              </p>
            )}
            {items.map((it) => (
              <div key={it.id} className="overflow-hidden rounded-xl border border-white/10 bg-black/30">
                <div className="flex items-center gap-2 px-3 py-2 text-xs">
                  <span className="rounded bg-gold-400/20 px-1.5 py-0.5 font-bold text-gold-300">Post</span>
                  <span className="flex-1 truncate font-medium">{it.title}</span>
                  <span className="text-white/40 tabular-nums">{it.at.toLocaleTimeString('pt-BR')}</span>
                  <button onClick={() => copyText(it.body)} className="rounded p-1 text-white/50 hover:text-white" title="Copiar">
                    <Copy className="size-3.5" />
                  </button>
                </div>
                {raw ? (
                  <pre className="max-h-72 overflow-auto border-t border-white/10 px-3 py-2 font-mono text-[11px] leading-relaxed whitespace-pre-wrap text-emerald-100/80">{it.body}</pre>
                ) : (
                  <BBCodeView source={it.body.split('\n\n— campos do formulário')[0]} className="max-h-72 overflow-auto border-t border-white/10 bg-white px-3 py-3 text-[13px] leading-relaxed text-neutral-800" />
                )}
              </div>
            ))}
          </div>
        </div>
      )}
      <button
        onClick={() => setOpen((o) => !o)}
        title={IS_DEMO ? 'O que seria publicado no tópico' : 'Dev Outbox: envios interceptados'}
        className="fixed top-1/2 right-0 z-[10000] flex -translate-y-1/2 flex-col items-center gap-2 rounded-l-xl border border-r-0 border-gold-400/50 bg-olive-950 px-1.5 py-3 text-[11px] font-bold text-gold-300 shadow-xl transition hover:bg-olive-900"
      >
        <Inbox className="size-4" />
        <span className="[writing-mode:vertical-rl]">{label}</span>
        {items.length > 0 && <span className="min-w-5 rounded-full bg-gold-400 px-1 text-center text-olive-950">{items.length}</span>}
      </button>
    </div>
  );
}
