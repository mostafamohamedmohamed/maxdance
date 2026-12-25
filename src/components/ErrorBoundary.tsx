import { Component, type ErrorInfo, type ReactNode } from 'react';
import { RefreshCw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  public componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('ErrorBoundary caught:', error, info);
  }

  private handleReload = () => {
    this.setState({ hasError: false, message: '' });
    window.location.reload();
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#0B0C0E] px-6 text-[#F3F4F6]">
          <div className="max-w-md border border-white/10 bg-[#121418] p-8 rounded-xl">
            <h1 className="text-xl font-semibold tracking-tight text-white">Something went wrong</h1>
            <p className="mt-2 text-sm leading-relaxed text-[#A1A9B8]">
              We hit an unexpected issue while loading your listening session. Reload to pick back up.
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#22C5A6] px-4 py-2 text-sm font-semibold text-[#0B0C0E] transition-colors hover:bg-[#2DD4B5] whitespace-nowrap"
            >
              <RefreshCw className="h-4 w-4" />
              Reload maxdance
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
