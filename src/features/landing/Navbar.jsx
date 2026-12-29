import { useEffect, useState } from 'react';
import { IconX } from '../../components/Icons';

export default function Navbar({ onMission, onHowItWorks, onImpact, onContact, onAuth }) {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const mobileLink =
    'text-[15px] font-medium text-slate-700 hover:text-blue-600 transition-colors py-3 border-b border-slate-100 text-left';

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled || menuOpen
          ? 'bg-white/95 backdrop-blur-xl shadow-sm border-b border-slate-100'
          : 'bg-transparent'
      }`}
    >
      <nav aria-label="Primary navigation" className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
        <a href="#hero" className="flex items-center gap-2.5 focus-visible:outline-2 focus-visible:outline-blue-600 rounded-lg">
          <img src="/eqovely.png" alt="Eqovely" className="h-8 w-auto" />
          <span className="text-[16px] font-bold tracking-tight text-slate-900">Eqovely</span>
        </a>

        <div className="hidden md:flex items-center gap-8">
          <button type="button" onClick={onHowItWorks} className="text-[13px] font-medium text-slate-600 hover:text-slate-900 transition-colors">
            How It Works
          </button>
          <button type="button" onClick={onMission} className="text-[13px] font-medium text-slate-600 hover:text-slate-900 transition-colors">
            Mission
          </button>
          <button type="button" onClick={onImpact} className="text-[13px] font-medium text-slate-600 hover:text-slate-900 transition-colors">
            Impact
          </button>
          <button type="button" onClick={onContact} className="text-[13px] font-medium text-slate-600 hover:text-slate-900 transition-colors">
            Contact
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onAuth}
            className="bg-blue-600 hover:bg-blue-700 text-white text-[13px] font-semibold px-5 py-2.5 rounded-full transition-all shadow-md shadow-blue-200 hover:-translate-y-0.5"
          >
            Sign In
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen((p) => !p)}
            aria-expanded={menuOpen}
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="md:hidden w-10 h-10 flex items-center justify-center rounded-xl hover:bg-slate-100 text-slate-700"
          >
            {menuOpen ? (
              <IconX className="w-5 h-5" />
            ) : (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-5 h-5" aria-hidden="true">
                <path d="M4 6h16M4 12h16M4 18h16" strokeLinecap="round" />
              </svg>
            )}
          </button>
        </div>
      </nav>

      {menuOpen && (
        <div className="md:hidden bg-white border-t border-slate-100 px-6 py-4 flex flex-col">
          <button type="button" onClick={() => { onHowItWorks(); setMenuOpen(false); }} className={mobileLink}>
            How It Works
          </button>
          <button type="button" onClick={() => { onMission(); setMenuOpen(false); }} className={mobileLink}>
            Mission
          </button>
          <button type="button" onClick={() => { onImpact(); setMenuOpen(false); }} className={mobileLink}>
            Impact
          </button>
          <button type="button" onClick={() => { onContact(); setMenuOpen(false); }} className={mobileLink}>
            Contact
          </button>
          <button
            type="button"
            onClick={() => { onAuth(); setMenuOpen(false); }}
            className="mt-4 w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-xl"
          >
            Sign In / Join Free
          </button>
        </div>
      )}
    </header>
  );
}
