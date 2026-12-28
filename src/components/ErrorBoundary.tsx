import { Component, type ErrorInfo, type ReactNode } from 'react';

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
      let friendly = 'Something went wrong while loading PetalKart.';
      if (this.state.errorMessage.includes('Quota exceeded')) {
        friendly =
          'Daily database quota has been reached. Quota resets daily at midnight Pacific.';
      } else if (this.state.errorMessage.includes('permission-denied')) {
        friendly =
          'Access was denied for this request. Please refresh and sign in with your Google account.';
      }

      return (
        <div className="min-h-screen bg-[#faf9f7] flex items-center justify-center px-6">
          <div className="max-w-md w-full bg-white border border-[#e4dfd6] rounded-lg p-8 text-center">
            <h1 className="font-display text-2xl font-semibold text-[#1a201d] mb-3">
              Unable to load view
            </h1>
            <p className="text-sm text-[#56605a] leading-relaxed mb-6">{friendly}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 text-sm font-medium bg-[#1e3a2f] text-white rounded-md hover:bg-[#152b22] transition-colors cursor-pointer"
            >
              Reload PetalKart
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
