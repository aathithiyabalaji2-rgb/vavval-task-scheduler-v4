import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCw } from 'lucide-react';

interface State { error: Error | null }

export default class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[VAVVAL S.O] Unhandled UI error', error, info.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="grid min-h-screen place-items-center px-6">
        <div className="glass glass-sheen max-w-md px-8 py-9 text-center">
          <div className="mx-auto mb-5 grid h-16 w-16 place-items-center rounded-[22px] border border-danger/30 bg-danger/15 text-danger">
            <AlertTriangle size={26} />
          </div>
          <h1 className="font-display text-xl font-bold">Something broke</h1>
          <p className="mt-2 text-sm text-[rgb(var(--text-muted))]">
            The interface hit an unexpected error. Reloading usually clears it.
          </p>
          <pre className="mt-4 max-h-32 overflow-auto rounded-xl border border-white/10 bg-black/30 p-3 text-left text-[11px] text-[rgb(var(--text-muted))]">
            {this.state.error.message}
          </pre>
          <button
            onClick={() => window.location.reload()}
            className="mt-6 inline-flex items-center gap-2 rounded-[15px] border border-white/20 bg-gradient-to-br from-primary-500/85 to-secondary-500/70 px-5 py-2.5 text-sm font-medium text-white transition hover:shadow-[0_0_34px_-8px_rgb(var(--primary) / 0.95)]"
          >
            <RotateCw size={15} /> Reload workspace
          </button>
        </div>
      </div>
    );
  }
}
