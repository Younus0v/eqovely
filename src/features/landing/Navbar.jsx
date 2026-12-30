import { useState } from 'react';
import BrandLogo from '../../components/BrandLogo';
import { IconSearch, IconX } from '../../components/Icons';

export default function Navbar({
  searchQuery = '',
  onSearchChange,
  onCatalog,
  onHowItWorks,
  onMission,
  onSafety,
  onContact,
  onAuth,
}) {
  const [menuOpen, setMenuOpen] = useState(false);

  const navLink =
    'text-[13px] font-medium text-[#4B5563] hover:text-[#111827] transition-colors whitespace-nowrap';
  const mobileLink =
    'text-[14px] font-medium text-[#111827] hover:text-[#2563EB] transition-colors py-2.5 border-b border-[#F3F4F6] text-left';

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    onCatalog?.();
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-md border-b border-[#E5E7EB]">
      <nav
        aria-label="Primary navigation"
        className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4"
      >
        <div className="flex items-center gap-6 min-w-0">
          <a href="#hero" className="flex items-center gap-2 shrink-0 rounded-lg">
            <BrandLogo size={28} />
            <span className="font-display text-[17px] font-bold tracking-tight text-[#111827]">
              Eqovely
            </span>
          </a>

          <div className="hidden lg:flex items-center gap-5">
            <button type="button" onClick={onCatalog} className={navLink}>
              Marketplace
            </button>
            <button type="button" onClick={onHowItWorks} className={navLink}>
              How it works
            </button>
            <button type="button" onClick={onMission} className={navLink}>
              Mission
            </button>
            <button type="button" onClick={onSafety} className={navLink}>
              Safety
            </button>
            <button type="button" onClick={onContact} className={navLink}>
              Contact
            </button>
          </div>
        </div>

        {/* Real marketplace header search bar */}
        {onSearchChange && (
          <form onSubmit={handleSearchSubmit} className="hidden md:flex flex-1 max-w-md relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9CA3AF] pointer-events-none">
              <IconSearch className="w-3.5 h-3.5" />
            </span>
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search laptops, desks, books, cities…"
              aria-label="Search marketplace items"
              className="w-full h-9 pl-9 pr-8 bg-[#F3F4F6] hover:bg-[#ECEEF2] focus:bg-white border border-transparent focus:border-[#2563EB] rounded-lg text-[13px] text-[#111827] placeholder-[#6B7280] focus:outline-none transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[#6B7280] hover:text-[#111827] p-0.5"
              >
                <IconX className="w-3.5 h-3.5" />
              </button>
            )}
          </form>
        )}

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onAuth}
            className="hidden sm:inline-flex text-[13px] font-medium text-[#374151] hover:text-[#111827] hover:bg-[#F3F4F6] px-3 py-1.5 rounded-lg transition-colors"
          >
            Sign in
          </button>
          <button
            type="button"
            onClick={onAuth}
            className="bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-[13px] font-semibold px-3.5 py-1.5 rounded-lg transition-colors"
          >
            Post item free
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen((p) => !p)}
            aria-expanded={menuOpen}
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="lg:hidden w-9 h-9 flex items-center justify-center rounded-lg hover:bg-[#F3F4F6] text-[#111827]"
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
        <div className="lg:hidden bg-white border-t border-[#E5E7EB] px-5 py-3 flex flex-col shadow-md">
          {onSearchChange && (
            <div className="relative mb-2 md:hidden">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9CA3AF]">
                <IconSearch className="w-3.5 h-3.5" />
              </span>
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search items or cities…"
                aria-label="Search marketplace items"
                className="w-full h-9 pl-9 pr-3 bg-[#F3F4F6] border border-[#E5E7EB] rounded-lg text-[13px] text-[#111827] focus:outline-none focus:border-[#2563EB]"
              />
            </div>
          )}
          <button type="button" onClick={() => { onCatalog(); setMenuOpen(false); }} className={mobileLink}>
            Marketplace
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
            className="mt-3 w-full bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-semibold py-2.5 rounded-lg text-[13.5px]"
          >
            Sign in or join free
          </button>
        </div>
      )}
    </header>
  );
}
