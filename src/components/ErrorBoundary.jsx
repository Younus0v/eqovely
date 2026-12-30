import React from 'react';
import { reportClientError } from '../lib/monitoring';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error('[Eqovely] Unhandled error:', error, info);
    reportClientError(error, {
      source: 'error_boundary',
      componentStack: info?.componentStack || '',
    });
  }

  render() {
    if (this.state.error) {
      return (
        <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-8 text-center">
          <div className="w-16 h-16 bg-red-100 rounded-2xl flex items-center justify-center mb-5 text-red-600">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-8 h-8" aria-hidden="true">
              <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" strokeLinecap="round" strokeLinejoin="round" />
              <line x1="12" y1="9" x2="12" y2="13" strokeLinecap="round" />
              <line x1="12" y1="17" x2="12.01" y2="17" strokeLinecap="round" />
            </svg>
          </div>
          <h1 className="text-[22px] font-bold text-slate-900 mb-2">Something went wrong</h1>
          <p className="text-[14px] text-slate-500 max-w-sm mb-6">
            An unexpected error occurred. Your data is safe. Try reloading or continuing below.
          </p>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => this.setState({ error: null })}
              className="bg-[#111827] hover:bg-[#1F2937] text-white font-semibold px-5 py-2.5 rounded-lg transition-colors text-[13.5px]"
            >
              Try Again
            </button>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="bg-white border border-[#D1D5DB] hover:border-[#111827] text-[#111827] font-semibold px-5 py-2.5 rounded-lg transition-colors text-[13.5px]"
            >
              Refresh Page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
