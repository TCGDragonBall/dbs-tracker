import React from 'react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: any;
  showDetails: boolean;
  copied: boolean;
}

const CHUNK_RELOAD_KEY = 'dbs_chunk_reload_ts';

function isChunkLoadError(err: unknown): boolean {
  const msg = (err instanceof Error ? err.message : String(err || '')).toLowerCase();
  const name = (err instanceof Error ? err.name : '').toLowerCase();
  return (
    name.includes('chunkloaderror') ||
    msg.includes('failed to fetch dynamically imported module') ||
    msg.includes('importing a module script failed') ||
    msg.includes('loading chunk') ||
    msg.includes('loading css chunk') ||
    msg.includes('error loading dynamically imported module')
  );
}

function trySingleAutoReloadOnChunkError(): boolean {
  try {
    const now = Date.now();
    const last = Number(window.sessionStorage.getItem(CHUNK_RELOAD_KEY) || '0');
    if (!last || now - last > 15000) {
      window.sessionStorage.setItem(CHUNK_RELOAD_KEY, String(now));
      window.location.reload();
      return true;
    }
  } catch {
    // Ignore storage errors (e.g. strict privacy modes)
  }
  return false;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null, showDetails: false, copied: false };
  }

  static getDerivedStateFromError(error: any): Partial<ErrorBoundaryState> {
    return { hasError: true, error };
  }

  componentDidCatch(error: any, errorInfo: any) {
    console.error("ErrorBoundary caught a React render error:", error, errorInfo);
    if (isChunkLoadError(error)) {
      trySingleAutoReloadOnChunkError();
    }
  }

  componentDidMount() {
    window.addEventListener('vite:preloadError', this.handleVitePreloadError as EventListener);
  }

  componentWillUnmount() {
    window.removeEventListener('vite:preloadError', this.handleVitePreloadError as EventListener);
  }

  handleVitePreloadError = (event: Event) => {
    // Recover cleanly once when a new production deploy replaces hashed JS/CSS chunks
    event.preventDefault();
    trySingleAutoReloadOnChunkError();
  };

  render() {
    if (this.state.hasError) {
      const rawErrorText =
        this.state.error instanceof Error
          ? `${this.state.error.name}: ${this.state.error.message}`
          : String(this.state.error || 'Unknown error');

      let message = "Algo salió mal al mostrar esta pantalla.";
      try {
        const parsed = JSON.parse(this.state.error?.message || '');
        if (parsed.error && parsed.error.includes("insufficient permissions")) {
          message = "No tienes permisos para realizar esta acción.";
        } else if (parsed.error && (parsed.error.includes("Quota") || parsed.error.includes("quota"))) {
          message = "Límite de cuota excedido. Por favor, inténtalo de nuevo mañana cuando se restablezca la cuota.";
        }
      } catch {
        if (rawErrorText.toLowerCase().includes("quota")) {
          message = "Límite de cuota excedido. Por favor, inténtalo de nuevo mañana cuando se restablezca la cuota.";
        } else if (isChunkLoadError(this.state.error)) {
          message = "Se ha publicado una nueva versión de DBS Tracker. Pulsa «Reintentar» para cargar los archivos actualizados.";
        }
      }

      const handleCopyDetails = () => {
        try {
          navigator.clipboard?.writeText(
            `${rawErrorText}\n${this.state.error?.stack || ''}`.trim()
          );
          this.setState({ copied: true });
          setTimeout(() => this.setState({ copied: false }), 2000);
        } catch {
          // Ignore clipboard errors
        }
      };

      return (
        <div className="flex flex-col items-center justify-center min-h-screen p-4 text-center bg-red-50">
          <h1 className="text-2xl font-bold text-red-600 mb-3">¡Ups!</h1>
          <p className="text-gray-700 mb-5 max-w-md">{message}</p>
          <div className="flex items-center gap-3">
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2 bg-red-600 text-white font-semibold rounded-lg hover:bg-red-700 transition-colors cursor-pointer"
            >
              Reintentar
            </button>
            <button
              onClick={() => this.setState((prev) => ({ showDetails: !prev.showDetails }))}
              className="px-3 py-2 text-xs font-medium text-gray-600 bg-white border border-gray-200 rounded-lg hover:bg-gray-100 transition-colors cursor-pointer"
            >
              {this.state.showDetails ? 'Ocultar detalle' : 'Ver detalle técnico'}
            </button>
          </div>
          {this.state.showDetails && (
            <div className="mt-4 w-full max-w-lg text-left bg-white border border-red-200 rounded-lg p-3 shadow-sm">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-red-600">Detalle técnico</span>
                <button
                  onClick={handleCopyDetails}
                  className="text-[11px] font-semibold text-gray-600 hover:text-gray-900 underline cursor-pointer"
                >
                  {this.state.copied ? '¡Copiado!' : 'Copiar'}
                </button>
              </div>
              <pre className="text-xs text-gray-700 whitespace-pre-wrap break-words font-mono max-h-40 overflow-auto">
                {rawErrorText}
              </pre>
            </div>
          )}
        </div>
      );
    }

    return this.props.children;
  }
}
