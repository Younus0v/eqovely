import { useCallback, useEffect, useRef, useState } from 'react';
import Modal from './Modal';
import { IconX } from './Icons';
import { toSafeImageUrl } from '../lib/security';

export default function PhotoLightbox({ images, startIdx = 0, onClose }) {
  const safeImages = (images || []).map((u) => toSafeImageUrl(u)).filter(Boolean);
  const [idx, setIdx] = useState(Math.min(startIdx, Math.max(0, safeImages.length - 1)));
  const touchStartX = useRef(null);

  const prev = useCallback(
    () => setIdx((p) => (p - 1 + safeImages.length) % safeImages.length),
    [safeImages.length]
  );
  const next = useCallback(
    () => setIdx((p) => (p + 1) % safeImages.length),
    [safeImages.length]
  );

  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'ArrowRight') next();
      if (e.key === 'ArrowLeft') prev();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [next, prev]);

  if (safeImages.length === 0) return null;

  return (
    <Modal open onClose={onClose} ariaLabel="Photo gallery lightbox" className="w-full max-w-4xl">
      <div
        className="relative bg-slate-950 rounded-3xl overflow-hidden flex items-center justify-center p-4 min-h-[55vh] max-h-[88dvh]"
        onTouchStart={(e) => {
          touchStartX.current = e.touches[0].clientX;
        }}
        onTouchEnd={(e) => {
          if (touchStartX.current === null) return;
          const diff = touchStartX.current - e.changedTouches[0].clientX;
          if (Math.abs(diff) > 50) {
            if (diff > 0) next();
            else prev();
          }
          touchStartX.current = null;
        }}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close gallery"
          className="absolute top-4 right-4 w-10 h-10 bg-white/15 hover:bg-white/25 text-white rounded-full flex items-center justify-center z-10"
        >
          <IconX />
        </button>

        <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-black/60 text-white text-[12px] font-medium px-3 py-1 rounded-full">
          {idx + 1} / {safeImages.length}
        </div>

        {safeImages.length > 1 && (
          <button
            type="button"
            onClick={prev}
            aria-label="Previous photo"
            className="absolute left-3 top-1/2 -translate-y-1/2 w-11 h-11 bg-white/15 hover:bg-white/25 text-white rounded-full flex items-center justify-center z-10"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="w-5 h-5" aria-hidden="true">
              <path d="M15 18l-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        )}

        <img
          key={idx}
          src={safeImages[idx]}
          alt={`Item photo ${idx + 1} of ${safeImages.length}`}
          className="max-w-full max-h-[76dvh] object-contain rounded-xl"
        />

        {safeImages.length > 1 && (
          <button
            type="button"
            onClick={next}
            aria-label="Next photo"
            className="absolute right-3 top-1/2 -translate-y-1/2 w-11 h-11 bg-white/15 hover:bg-white/25 text-white rounded-full flex items-center justify-center z-10"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="w-5 h-5" aria-hidden="true">
              <path d="M9 18l6-6-6-6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        )}

        {safeImages.length > 1 && (
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">
            {safeImages.map((_, i) => (
              <button
                key={i}
                type="button"
                aria-label={`View photo ${i + 1}`}
                onClick={() => setIdx(i)}
                className={`w-2.5 h-2.5 rounded-full transition-all ${
                  i === idx ? 'bg-white scale-110' : 'bg-white/40 hover:bg-white/70'
                }`}
              />
            ))}
          </div>
        )}
      </div>
    </Modal>
  );
}
