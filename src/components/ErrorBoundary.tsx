import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    let readable = error.message || 'An unexpected error occurred.';
    try {
      const parsed = JSON.parse(error.message);
      if (parsed?.error) {
        readable = `Database access error (${parsed.operationType || 'operation'}): ${parsed.error}`;
      }
    } catch {
      // Keep original message
    }
    return { hasError: true, message: readable };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F5F3EE] text-[#17191B] flex items-center justify-center px-6">
          <div className="max-w-lg w-full border border-[#17191B]/15 bg-white p-8">
            <p className="text-xs tracking-widest uppercase text-[#737B80] mb-2">TWRSTOREE</p>
            <h1 className="font-serif text-3xl font-medium mb-3">Something interrupted this view.</h1>
            <p className="text-sm text-[#737B80] leading-relaxed mb-6 break-words">{this.state.message}</p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.href = '/';
              }}
              className="px-5 py-2.5 bg-[#17191B] text-[#F5F3EE] text-xs font-medium tracking-wider uppercase hover:bg-[#294C45] transition-colors cursor-pointer"
            >
              Return to Storefront
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
