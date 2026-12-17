import { Component, type ReactNode } from 'react';
import { RefreshCw, TriangleAlert } from 'lucide-react';

export class ErrorBoundary extends Component<{ children: ReactNode; resetKey?: string }, { error: Error | null }> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidUpdate(prev: { resetKey?: string }) {
    if (prev.resetKey !== this.props.resetKey && this.state.error) this.setState({ error: null });
  }

  componentDidCatch(error: Error) {
    console.error('[CFO] erro de interface:', error);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="mx-auto mt-10 max-w-lg rounded-2xl border border-red-200 bg-red-50 p-6 text-center dark:border-red-900/50 dark:bg-red-950/30">
        <TriangleAlert className="mx-auto mb-3 size-8 text-red-500" />
        <h2 className="font-display text-lg font-semibold tracking-wide text-red-800 uppercase dark:text-red-200">Algo deu errado nesta tela</h2>
        <p className="mt-1 text-sm text-red-700/80 dark:text-red-200/70">Tente recarregar a página. Se continuar, avise o desenvolvedor.</p>
        <button
          onClick={() => window.location.reload()}
          className="mt-4 inline-flex h-10 items-center gap-2 rounded-xl bg-red-600 px-4 text-sm font-semibold text-white hover:bg-red-700"
        >
          <RefreshCw className="size-4" /> Recarregar
        </button>
      </div>
    );
  }
}
