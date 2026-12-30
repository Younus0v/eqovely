import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timersRef = useRef(new Set());

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      for (const t of timers) clearTimeout(t);
      timers.clear();
    };
  }, []);

  const addToast = useCallback((message, type = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    const timer = setTimeout(() => {
      timersRef.current.delete(timer);
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
    timersRef.current.add(timer);
  }, []);

  useEffect(() => {
    const onGlobalToast = (e) => {
      if (e.detail?.message) {
        addToast(e.detail.message, e.detail.type || 'info');
      }
    };
    window.addEventListener('eq:toast', onGlobalToast);
    return () => window.removeEventListener('eq:toast', onGlobalToast);
  }, [addToast]);

  return (
    <ToastContext.Provider value={addToast}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-[200] flex flex-col gap-2 items-center pointer-events-none px-4"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            role={t.type === 'error' ? 'alert' : 'status'}
            aria-live={t.type === 'error' ? 'assertive' : 'polite'}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl shadow-2xl text-white text-[13px] font-semibold animate-toast-in pointer-events-auto max-w-md text-center ${
              t.type === 'success'
                ? 'bg-[#111827]'
                : t.type === 'error'
                ? 'bg-red-600'
                : 'bg-[#1F2937]'
            }`}
          >
            <span aria-hidden="true">
              {t.type === 'success' ? '✓' : t.type === 'error' ? '✕' : 'ℹ'}
            </span>
            <span>{t.message}</span>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    return () => {};
  }
  return ctx;
}
