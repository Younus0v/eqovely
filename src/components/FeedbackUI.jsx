import { useEffect, useState } from 'react';

export function OfflineBanner() {
  const [online, setOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);

  if (online) return null;

  return (
    <div
      role="alert"
      aria-live="assertive"
      className="fixed top-0 left-0 right-0 z-[999] bg-amber-500 text-white text-[13px] font-semibold text-center py-2.5 px-4 flex items-center justify-center gap-2"
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4 shrink-0" aria-hidden="true">
        <path d="M1 1l22 22M16.72 11.06A10.94 10.94 0 0119 12.55M5 12.55a10.94 10.94 0 015.17-2.39M10.71 5.05A16 16 0 0122.56 9M1.42 9a15.91 15.91 0 014.7-2.88M8.53 16.11a6 6 0 016.95 0M12 20h.01" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      You're offline — some features may not work until your connection is restored.
    </div>
  );
}

export function SkipLink() {
  return (
    <a
      href="#main-content"
      className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[9999] focus:bg-blue-600 focus:text-white focus:px-4 focus:py-2 focus:rounded-lg focus:text-[14px] focus:font-semibold"
    >
      Skip to main content
    </a>
  );
}

export function SkeletonCard() {
  return (
    <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden animate-pulse">
      <div className="w-full h-44 bg-slate-200" />
      <div className="p-4 space-y-3">
        <div className="h-4 bg-slate-200 rounded-full w-3/4" />
        <div className="h-3 bg-slate-100 rounded-full w-1/2" />
        <div className="flex gap-2">
          <div className="h-6 bg-slate-100 rounded-full w-16" />
          <div className="h-6 bg-slate-100 rounded-full w-20" />
        </div>
        <div className="h-9 bg-slate-100 rounded-xl w-full mt-2" />
      </div>
    </div>
  );
}

export function SkeletonRow() {
  return (
    <div className="flex items-center gap-3 px-5 py-3.5 animate-pulse border-b border-slate-50">
      <div className="w-12 h-12 bg-slate-200 rounded-xl shrink-0" />
      <div className="flex-1 space-y-2">
        <div className="h-3.5 bg-slate-200 rounded-full w-1/3" />
        <div className="h-3 bg-slate-100 rounded-full w-2/3" />
      </div>
    </div>
  );
}

export function EmptyState({ icon, title, body, action, onAction }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
      <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center mb-4 text-slate-400">
        {icon}
      </div>
      <h3 className="text-[16px] font-bold text-slate-800 mb-2">{title}</h3>
      <p className="text-[13px] text-slate-500 max-w-xs leading-relaxed mb-5">{body}</p>
      {action && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-5 py-2.5 rounded-xl text-[13px] transition-all"
        >
          {action}
        </button>
      )}
    </div>
  );
}

export function CookieBanner({ onPrivacy }) {
  const [visible, setVisible] = useState(() => {
    try {
      return !localStorage.getItem('eq_cookie_consent');
    } catch {
      return false;
    }
  });

  if (!visible) return null;

  const dismiss = (val) => {
    try {
      localStorage.setItem('eq_cookie_consent', val);
    } catch {
      // Ignore
    }
    setVisible(false);
  };

  return (
    <div className="fixed bottom-16 md:bottom-0 left-0 right-0 z-[45] bg-slate-900 border-t border-slate-700 px-6 py-4">
      <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <p className="text-[13px] text-slate-300 leading-relaxed max-w-2xl">
          We use essential storage only to keep you signed in. No advertising or tracking cookies. Read our{' '}
          <button
            type="button"
            onClick={onPrivacy}
            className="text-blue-400 hover:text-blue-300 underline font-medium"
          >
            Privacy Policy
          </button>
          .
        </p>
        <div className="flex gap-3 shrink-0">
          <button
            type="button"
            onClick={() => dismiss('accepted')}
            className="bg-blue-600 hover:bg-blue-700 text-white text-[13px] font-semibold px-5 py-2.5 rounded-xl transition-all"
          >
            Got it
          </button>
          <button
            type="button"
            onClick={() => dismiss('declined')}
            className="bg-slate-700 hover:bg-slate-600 text-slate-300 text-[13px] font-medium px-4 py-2.5 rounded-xl transition-all"
          >
            Dismiss
          </button>
        </div>
      </div>
    </div>
  );
}

export function BackToTopButton() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 400);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (!visible) return null;

  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      className="fixed bottom-20 md:bottom-8 right-6 z-[40] w-11 h-11 bg-slate-900 hover:bg-blue-600 text-white rounded-full shadow-xl flex items-center justify-center transition-all hover:-translate-y-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
      aria-label="Back to top"
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="w-4 h-4" aria-hidden="true">
        <path d="M18 15l-6-6-6 6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );
}
