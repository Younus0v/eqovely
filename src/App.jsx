import { lazy, Suspense, useEffect, useState } from 'react';
import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/react';
import ErrorBoundary from './components/ErrorBoundary';
import { ToastProvider, useToast } from './contexts/ToastContext';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import {
  BackToTopButton,
  OfflineBanner,
  SkipLink,
} from './components/FeedbackUI';
import {
  ContactModal,
  PrivacyPolicyModal,
  ProhibitedItemsModal,
  TermsModal,
} from './components/LegalModals';
import Navbar from './features/landing/Navbar';
import Hero from './features/landing/Hero';
import HowItWorksSection from './features/landing/HowItWorksSection';
import LandingListingPreview from './features/landing/LandingListingPreview';
import MissionSection from './features/landing/MissionSection';
import Footer from './features/landing/Footer';
import { fetchListingById } from './lib/api';
import { IconLoader } from './components/Icons';
import BrandLogo from './components/BrandLogo';
import NotFoundPage from './components/NotFoundPage';

const AuthModal = lazy(() => import('./features/auth/AuthModal'));
const PasswordResetModal = lazy(() => import('./features/auth/PasswordResetModal'));
const Dashboard = lazy(() => import('./features/dashboard/Dashboard'));
const ListingDetailModal = lazy(() => import('./features/listings/ListingDetailModal'));

function PageLoader() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#F7F8F9] gap-3 text-[#6B7280]">
      <BrandLogo size={38} />
      <IconLoader className="w-5 h-5 text-[#111827]" />
    </div>
  );
}

function AppShell() {
  const {
    user,
    loading,
    isAdmin,
    isDonor,
    isPasswordRecovery,
    clearPasswordRecovery,
    refreshProfile,
    updateLocalUser,
    signOut,
  } = useAuth();
  const showToast = useToast();

  const [pathname, setPathname] = useState(() =>
    typeof window !== 'undefined' ? window.location.pathname || '/' : '/'
  );
  const [dashView, setDashView] = useState('feed');
  const [showAuth, setShowAuth] = useState(false);
  const [showPrivacy, setShowPrivacy] = useState(false);
  const [showTerms, setShowTerms] = useState(false);
  const [showSafety, setShowSafety] = useState(false);
  const [showContact, setShowContact] = useState(false);
  const [publicSearch, setPublicSearch] = useState('');
  const [publicPreviewListing, setPublicPreviewListing] = useState(null);
  const [deepLinkListingId, setDeepLinkListingId] = useState(() => {
    try {
      return new URLSearchParams(window.location.search).get('listing');
    } catch {
      return null;
    }
  });
  const [initialLocation, setInitialLocation] = useState(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      return (params.get('loc') || params.get('city') || '').trim().slice(0, 80);
    } catch {
      return '';
    }
  });

  useEffect(() => {
    const onPopState = () => setPathname(window.location.pathname || '/');
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const isUnknownRoute = pathname !== '/' && pathname !== '/index.html';

  const handleGoHome = () => {
    try {
      window.history.pushState(null, '', '/');
    } catch {
      // Ignore history API restrictions
    }
    setPathname('/');
  };

  // For logged-out visitors opening a ?listing=<id> share link, open the public detail modal directly
  useEffect(() => {
    if (loading || user || !deepLinkListingId || isUnknownRoute) return;
    let active = true;
    fetchListingById(deepLinkListingId).then((item) => {
      if (!active) return;
      if (item) {
        setPublicPreviewListing(item);
      } else {
        setDeepLinkListingId(null);
        try {
          const url = new URL(window.location.href);
          url.searchParams.delete('listing');
          window.history.replaceState(null, '', url.pathname + url.search);
        } catch {
          // Ignore
        }
        showToast('That listing is no longer available.', 'info');
      }
    });
    return () => {
      active = false;
    };
  }, [loading, user, deepLinkListingId, isUnknownRoute, showToast]);

  const clearDeepLink = () => {
    setDeepLinkListingId(null);
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete('listing');
      window.history.replaceState(null, '', url.pathname + url.search);
    } catch {
      // Ignore
    }
  };

  const clearInitialLocation = () => {
    setInitialLocation('');
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete('loc');
      url.searchParams.delete('city');
      window.history.replaceState(null, '', url.pathname + url.search);
    } catch {
      // Ignore
    }
  };

  const scrollToId = (id) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  if (loading) {
    return <PageLoader />;
  }

  if (isUnknownRoute) {
    return <NotFoundPage pathname={pathname} onGoHome={handleGoHome} />;
  }

  return (
    <>
      <SkipLink />
      <OfflineBanner />
      <BackToTopButton />

      <Suspense fallback={null}>
        {isPasswordRecovery && <PasswordResetModal onClose={clearPasswordRecovery} />}
        {showAuth && (
          <AuthModal
            onClose={() => setShowAuth(false)}
            onSuccess={() => {
              setShowAuth(false);
              setPublicPreviewListing(null);
              setDashView('feed');
            }}
          />
        )}
        {!user && publicPreviewListing && (
          <ListingDetailModal
            listing={publicPreviewListing}
            user={null}
            onClose={() => {
              setPublicPreviewListing(null);
              clearDeepLink();
            }}
            onRequireAuth={() => {
              setPublicPreviewListing(null);
              setShowAuth(true);
            }}
            onToast={showToast}
          />
        )}
      </Suspense>
      {showPrivacy && <PrivacyPolicyModal onClose={() => setShowPrivacy(false)} />}
      {showTerms && <TermsModal onClose={() => setShowTerms(false)} />}
      {showSafety && <ProhibitedItemsModal onClose={() => setShowSafety(false)} />}
      {showContact && <ContactModal onClose={() => setShowContact(false)} />}

      {user ? (
        <Suspense fallback={<PageLoader />}>
          <Dashboard
            key={user.id}
            user={user}
            isAdmin={isAdmin}
            isDonor={isDonor}
            dashView={dashView}
            setDashView={setDashView}
            onSignOut={signOut}
            onProfileUpdated={updateLocalUser}
            onRefreshProfile={refreshProfile}
            onOpenPrivacy={() => setShowPrivacy(true)}
            onOpenTerms={() => setShowTerms(true)}
            onOpenSafety={() => setShowSafety(true)}
            onOpenContact={() => setShowContact(true)}
            deepLinkListingId={deepLinkListingId}
            onClearDeepLink={clearDeepLink}
            initialLocation={initialLocation}
            onClearInitialLocation={clearInitialLocation}
          />
        </Suspense>
      ) : (
        <div className="font-sans antialiased text-[#111827] bg-[#F7F8F9]">
          <Navbar
            searchQuery={publicSearch}
            onSearchChange={setPublicSearch}
            onCatalog={() => scrollToId('catalog-preview')}
            onHowItWorks={() => scrollToId('how-it-works')}
            onMission={() => scrollToId('mission')}
            onSafety={() => setShowSafety(true)}
            onContact={() => setShowContact(true)}
            onAuth={() => setShowAuth(true)}
          />
          <main id="main-content">
            <Hero
              onBrowse={() => scrollToId('catalog-preview')}
              onDonate={() => setShowAuth(true)}
            />
            <LandingListingPreview
              searchQuery={publicSearch}
              onSearchChange={setPublicSearch}
              initialLocation={initialLocation}
              onClearLocation={clearInitialLocation}
              onAuth={() => setShowAuth(true)}
              onSelectListing={(item) => setPublicPreviewListing(item)}
              onToast={showToast}
            />
            <HowItWorksSection
              onBrowse={() => scrollToId('catalog-preview')}
              onDonate={() => setShowAuth(true)}
              onAuth={() => setShowAuth(true)}
              user={null}
            />
            <MissionSection onSafety={() => setShowSafety(true)} />
          </main>
          <Footer
            onPrivacy={() => setShowPrivacy(true)}
            onTerms={() => setShowTerms(true)}
            onSafety={() => setShowSafety(true)}
            onContact={() => setShowContact(true)}
          />
        </div>
      )}
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <AuthProvider>
          <AppShell />
          <Analytics />
          <SpeedInsights />
        </AuthProvider>
      </ToastProvider>
    </ErrorBoundary>
  );
}
