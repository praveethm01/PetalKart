import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Flower2, RotateCcw } from 'lucide-react';
import { resetLocalDemoData } from '../lib/localBackend';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    errorMessage: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, errorMessage: error.message };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('PetalKart ErrorBoundary caught:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#faf7f2] flex items-center justify-center px-6">
          <div className="max-w-md w-full bg-white border border-[#e5ddd0] rounded-2xl p-8 text-center shadow-sm">
            <div className="mx-auto w-12 h-12 rounded-full bg-[#e6efe9] text-[#173228] flex items-center justify-center mb-4">
              <Flower2 className="h-6 w-6" />
            </div>
            <h1 className="font-display text-2xl font-semibold text-[#171d1a] mb-2">
              Let&apos;s refresh PetalKart
            </h1>
            <p className="text-sm text-[#56615b] leading-relaxed mb-6">
              Something unexpected interrupted this screen. You can reload normally or reset the
              local demo workspace if cached data caused the issue.
            </p>
            <div className="flex flex-col sm:flex-row gap-2.5 justify-center">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-5 py-2.5 text-sm font-medium bg-[#173228] text-white rounded-lg hover:bg-[#0f241c] transition-colors cursor-pointer"
              >
                Reload page
              </button>
              <button
                type="button"
                onClick={() => {
                  resetLocalDemoData();
                  window.location.reload();
                }}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-medium border border-[#e5ddd0] rounded-lg text-[#171d1a] hover:bg-[#f2ece2] transition-colors cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
                Reset workspace
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
