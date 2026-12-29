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
      className="fixed top-0 left-0 right-0 z-[999] bg-[#B45309] text-white text-[13px] font-semibold text-center py-2.5 px-4 flex items-center justify-center gap-2"
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4 shrink-0" aria-hidden="true">
        <path d="M1 1l22 22M16.72 11.06A10.94 10.94 0 0119 12.55M5 12.55a10.94 10.94 0 015.17-2.39M10.71 5.05A16 16 0 0122.56 9M1.42 9a15.91 15.91 0 014.7-2.88M8.53 16.11a6 6 0 016.95 0M12 20h.01" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      You&apos;re offline — reconnect to load or update surplus listings.
    </div>
  );
}

export function SkipLink() {
  return (
    <a
      href="#main-content"
      className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[9999] focus:bg-[#141619] focus:text-white focus:px-4 focus:py-2 focus:rounded-lg focus:text-[13px] focus:font-semibold"
    >
      Skip to main content
    </a>
  );
}

export function SkeletonCard() {
  return (
    <div className="bg-white rounded-xl border border-[#DDE2E7] overflow-hidden animate-pulse">
      <div className="w-full h-44 bg-[#EEF1F4]" />
      <div className="p-4 space-y-3">
        <div className="h-4 bg-[#EEF1F4] rounded w-3/4" />
        <div className="h-3 bg-[#F3F5F7] rounded w-1/2" />
        <div className="flex gap-2">
          <div className="h-5 bg-[#F3F5F7] rounded w-16" />
          <div className="h-5 bg-[#F3F5F7] rounded w-20" />
        </div>
        <div className="h-9 bg-[#F3F5F7] rounded-lg w-full mt-2" />
      </div>
    </div>
  );
}

export function SkeletonRow() {
  return (
    <div className="flex items-center gap-3 px-5 py-3.5 animate-pulse border-b border-[#EEF1F4]">
      <div className="w-12 h-12 bg-[#EEF1F4] rounded-lg shrink-0" />
      <div className="flex-1 space-y-2">
        <div className="h-3.5 bg-[#EEF1F4] rounded w-1/3" />
        <div className="h-3 bg-[#F3F5F7] rounded w-2/3" />
      </div>
    </div>
  );
}

export function EmptyState({ icon, title, body, action, onAction }) {
  return (
    <div className="flex flex-col items-center justify-center py-14 px-6 text-center bg-white border border-[#DDE2E7] rounded-xl">
      <div className="w-12 h-12 bg-[#EEF1F4] rounded-xl flex items-center justify-center mb-4 text-[#596470]">
        {icon}
      </div>
      <h3 className="text-[16px] font-bold text-[#141619] mb-1.5">{title}</h3>
      <p className="text-[13px] text-[#596470] max-w-sm leading-relaxed mb-5">{body}</p>
      {action && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="bg-[#141619] hover:bg-[#272B30] text-white font-semibold px-5 py-2.5 rounded-lg text-[13px] transition-colors"
        >
          {action}
        </button>
      )}
    </div>
  );
}

export function BackToTopButton() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 1000);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (!visible) return null;

  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      className="fixed bottom-20 md:bottom-5 right-4 z-[40] w-9 h-9 bg-white/95 hover:bg-[#141619] text-[#141619] hover:text-white border border-[#DDE2E7] hover:border-[#141619] rounded-lg shadow-md flex items-center justify-center transition-colors"
      aria-label="Back to top"
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="w-4 h-4" aria-hidden="true">
        <path d="M18 15l-6-6-6 6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );
}
