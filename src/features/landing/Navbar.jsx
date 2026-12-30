import { useEffect, useState } from 'react';
import BrandLogo from '../../components/BrandLogo';
import { IconX } from '../../components/Icons';

export default function Navbar({ onCatalog, onHowItWorks, onMission, onSafety, onContact, onAuth }) {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const lightMode = scrolled || menuOpen;

  const navLink = lightMode
    ? 'text-[13.5px] font-medium text-[#465B54] hover:text-[#0B4F3F] transition-colors'
    : 'text-[13.5px] font-medium text-[#D3E5DE] hover:text-white transition-colors';

  const mobileLink =
    'text-[15px] font-medium text-[#10201B] hover:text-[#0B4F3F] transition-colors py-3 border-b border-[#EDF2EF] text-left';

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-200 ${
        lightMode
          ? 'bg-white/95 backdrop-blur-md border-b border-[#DCE3DF] shadow-[0_1px_12px_rgba(16,32,27,0.05)]'
          : 'bg-[#0B4F3F]/90 backdrop-blur-md border-b border-white/10'
      }`}
    >
      <nav
        aria-label="Primary navigation"
        className="max-w-6xl mx-auto px-5 sm:px-6 h-16 flex items-center justify-between gap-4"
      >
        <a href="#hero" className="flex items-center gap-2.5 rounded-xl">
          <BrandLogo size={34} className={lightMode ? '' : 'ring-1 ring-white/20 rounded-[9px]'} />
          <span
            className={`font-display text-[19px] font-extrabold tracking-tight transition-colors ${
              lightMode ? 'text-[#10201B]' : 'text-white'
            }`}
          >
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
            className={`hidden sm:inline-flex text-[13.5px] font-semibold px-3 py-2 rounded-lg transition-colors ${
              lightMode
                ? 'text-[#10201B] hover:text-[#0B4F3F] hover:bg-[#EBF3F0]'
                : 'text-[#E2F1EB] hover:text-white hover:bg-white/10'
            }`}
          >
            Sign in
          </button>
          <button
            type="button"
            onClick={onAuth}
            className={`text-[13.5px] font-semibold px-4 py-2 rounded-lg transition-colors ${
              lightMode
                ? 'bg-[#0B4F3F] hover:bg-[#083A2E] text-white'
                : 'bg-[#F59E0B] hover:bg-[#D97706] text-[#10201B]'
            }`}
          >
            List surplus
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen((p) => !p)}
            aria-expanded={menuOpen}
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className={`md:hidden w-10 h-10 flex items-center justify-center rounded-lg transition-colors ${
              lightMode
                ? 'hover:bg-[#EDF2EF] text-[#10201B]'
                : 'hover:bg-white/10 text-white'
            }`}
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
        <div className="md:hidden bg-white border-t border-[#DCE3DF] px-6 py-4 flex flex-col shadow-lg">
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
            className="mt-4 w-full bg-[#0B4F3F] hover:bg-[#083A2E] text-white font-semibold py-3 rounded-lg text-[14px]"
          >
            Sign in or join free
          </button>
        </div>
      )}
    </header>
  );
}
