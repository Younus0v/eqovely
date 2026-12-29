import { useEffect, useState } from 'react';
import { IconX } from '../../components/Icons';

export default function Navbar({ onCatalog, onHowItWorks, onMission, onSafety, onContact, onAuth }) {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const navLink =
    'text-[13.5px] font-medium text-[#596470] hover:text-[#141619] transition-colors';
  const mobileLink =
    'text-[15px] font-medium text-[#141619] hover:text-[#DC2626] transition-colors py-3 border-b border-[#EEF1F4] text-left';

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-colors duration-200 ${
        scrolled || menuOpen
          ? 'bg-white/95 backdrop-blur-md border-b border-[#DDE2E7]'
          : 'bg-[#F8F9FA]/90 backdrop-blur-sm border-b border-transparent'
      }`}
    >
      <nav aria-label="Primary navigation" className="max-w-6xl mx-auto px-5 sm:px-6 h-16 flex items-center justify-between gap-4">
        <a href="#hero" className="flex items-center gap-2.5 rounded-md">
          <img src="/eqovely.png" alt="Eqovely" className="h-8 w-auto" />
          <span className="font-display text-[18px] font-extrabold tracking-tight text-[#141619]">
            Eqovely
          </span>
        </a>

        <div className="hidden md:flex items-center gap-7">
          <button type="button" onClick={onCatalog} className={navLink}>
            Catalog
          </button>
          <button type="button" onClick={onHowItWorks} className={navLink}>
            How it works
          </button>
          <button type="button" onClick={onMission} className={navLink}>
            Mission
          </button>
          <button type="button" onClick={onSafety} className={navLink}>
            Safety policy
          </button>
          <button type="button" onClick={onContact} className={navLink}>
            Contact
          </button>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onAuth}
            className="hidden sm:inline-flex text-[13.5px] font-semibold text-[#141619] hover:text-[#DC2626] px-3 py-2 transition-colors"
          >
            Sign in
          </button>
          <button
            type="button"
            onClick={onAuth}
            className="bg-[#141619] hover:bg-[#272B30] text-white text-[13.5px] font-semibold px-4 py-2 rounded-lg transition-colors"
          >
            List surplus
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen((p) => !p)}
            aria-expanded={menuOpen}
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="md:hidden w-10 h-10 flex items-center justify-center rounded-lg hover:bg-[#EEF1F4] text-[#141619]"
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
        <div className="md:hidden bg-white border-t border-[#DDE2E7] px-6 py-4 flex flex-col">
          <button type="button" onClick={() => { onCatalog(); setMenuOpen(false); }} className={mobileLink}>
            Catalog
          </button>
          <button type="button" onClick={() => { onHowItWorks(); setMenuOpen(false); }} className={mobileLink}>
            How it works
          </button>
          <button type="button" onClick={() => { onMission(); setMenuOpen(false); }} className={mobileLink}>
            Mission
          </button>
          <button type="button" onClick={() => { onSafety(); setMenuOpen(false); }} className={mobileLink}>
            Safety policy
          </button>
          <button type="button" onClick={() => { onContact(); setMenuOpen(false); }} className={mobileLink}>
            Contact
          </button>
          <button
            type="button"
            onClick={() => { onAuth(); setMenuOpen(false); }}
            className="mt-4 w-full bg-[#141619] hover:bg-[#272B30] text-white font-semibold py-3 rounded-lg text-[14px]"
          >
            Sign in or join free
          </button>
        </div>
      )}
    </header>
  );
}
