import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
  isQuotaError: boolean;
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      message: '',
      isQuotaError: false,
    };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    const raw = error.message || 'Ocurrió un error inesperado.';
    let friendly = raw;
    let isQuotaError = raw.toLowerCase().includes('quota exceeded');

    try {
      const parsed = JSON.parse(raw) as { error?: string; operationType?: string };
      if (parsed && typeof parsed.error === 'string') {
        if (parsed.error.toLowerCase().includes('quota exceeded')) {
          isQuotaError = true;
        } else if (
          parsed.error.toLowerCase().includes('missing or insufficient permissions')
        ) {
          friendly =
            'No se pudieron guardar o leer tus datos por permisos de seguridad en Firestore.';
        } else {
          friendly = parsed.error;
        }
      }
    } catch {
      // Non-JSON error message
    }

    return {
      hasError: true,
      message: isQuotaError
        ? 'Se alcanzó el límite diario gratuito de operaciones en la base de datos. Intenta nuevamente mañana.'
        : friendly,
      isQuotaError,
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Uncaught application error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen w-full bg-[#09061a] text-slate-50 flex items-center justify-center p-5">
          <div className="glass-shell rounded-3xl max-w-md w-full p-7 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-500/20 border border-rose-400/35 text-rose-300 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" aria-hidden="true" />
            </div>
            <h1 className="font-display text-lg font-semibold text-white">
              {this.state.isQuotaError
                ? 'Límite diario alcanzado'
                : 'Ocurrió un problema'}
            </h1>
            <p className="text-xs text-slate-300 leading-relaxed">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold text-white bg-[#5B3DF5] hover:bg-[#6d52ff] shadow-lg shadow-[#5B3DF5]/35 transition-all cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Recargar aplicación</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
