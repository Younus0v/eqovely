import { lazy, Suspense, useEffect, useState } from 'react';
import ErrorBoundary from './components/ErrorBoundary';
import { ToastProvider } from './contexts/ToastContext';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import {
  BackToTopButton,
  CookieBanner,
  OfflineBanner,
  SkipLink,
} from './components/FeedbackUI';
import {
  ContactModal,
  PrivacyPolicyModal,
  TermsModal,
} from './components/LegalModals';
import Navbar from './features/landing/Navbar';
import Hero from './features/landing/Hero';
import HowItWorksSection from './features/landing/HowItWorksSection';
import LandingListingPreview from './features/landing/LandingListingPreview';
import MissionSection from './features/landing/MissionSection';
import ImpactSection from './features/landing/ImpactSection';
import Footer from './features/landing/Footer';
import { IconLoader } from './components/Icons';

const AuthModal = lazy(() => import('./features/auth/AuthModal'));
const PasswordResetModal = lazy(() => import('./features/auth/PasswordResetModal'));
const Dashboard = lazy(() => import('./features/dashboard/Dashboard'));

function PageLoader() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-white gap-3 text-slate-500">
      <img src="/eqovely.png" alt="Eqovely" className="h-10 w-auto" />
      <IconLoader className="w-6 h-6 text-blue-600" />
    </div>
  );
}

function AppShell() {
  const {
    user,
    loading,
    isAdmin,
    isDonor,
    isRecipient,
    isPasswordRecovery,
    clearPasswordRecovery,
    updateLocalUser,
    signOut,
  } = useAuth();

  const [dashView, setDashView] = useState('feed');
  const [showAuth, setShowAuth] = useState(false);
  const [showPrivacy, setShowPrivacy] = useState(false);
  const [showTerms, setShowTerms] = useState(false);
  const [showContact, setShowContact] = useState(false);
  const [deepLinkListingId, setDeepLinkListingId] = useState(() => {
    try {
      return new URLSearchParams(window.location.search).get('listing');
    } catch {
      return null;
    }
  });

  // If a logged-out visitor opens a ?listing=<id> share link, prompt them to sign in
  useEffect(() => {
    if (!loading && !user && deepLinkListingId) {
      setShowAuth(true);
    }
  }, [loading, user, deepLinkListingId]);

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

  const scrollToId = (id) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  if (loading) {
    return <PageLoader />;
  }

  return (
    <>
      <SkipLink />
      <OfflineBanner />
      <CookieBanner onPrivacy={() => setShowPrivacy(true)} />
      <BackToTopButton />

      <Suspense fallback={null}>
        {isPasswordRecovery && <PasswordResetModal onClose={clearPasswordRecovery} />}
        {showAuth && (
          <AuthModal
            onClose={() => setShowAuth(false)}
            onSuccess={() => {
              setShowAuth(false);
              setDashView('feed');
            }}
          />
        )}
      </Suspense>
      {showPrivacy && <PrivacyPolicyModal onClose={() => setShowPrivacy(false)} />}
      {showTerms && <TermsModal onClose={() => setShowTerms(false)} />}
      {showContact && <ContactModal onClose={() => setShowContact(false)} />}

      {user ? (
        <Suspense fallback={<PageLoader />}>
          <Dashboard
            user={user}
            isAdmin={isAdmin}
            isDonor={isDonor}
            isRecipient={isRecipient}
            dashView={dashView}
            setDashView={setDashView}
            onSignOut={signOut}
            onProfileUpdated={updateLocalUser}
            onOpenPrivacy={() => setShowPrivacy(true)}
            onOpenTerms={() => setShowTerms(true)}
            onOpenContact={() => setShowContact(true)}
            deepLinkListingId={deepLinkListingId}
            onClearDeepLink={clearDeepLink}
          />
        </Suspense>
      ) : (
        <div className="font-sans antialiased text-slate-900 bg-white">
          <Navbar
            onHowItWorks={() => scrollToId('how-it-works')}
            onMission={() => scrollToId('mission')}
            onImpact={() => scrollToId('impact')}
            onContact={() => setShowContact(true)}
            onAuth={() => setShowAuth(true)}
          />
          <main id="main-content">
            <Hero
              onBrowse={() => setShowAuth(true)}
              onDonate={() => setShowAuth(true)}
            />
            <HowItWorksSection
              onBrowse={() => setShowAuth(true)}
              onDonate={() => setShowAuth(true)}
              onAuth={() => setShowAuth(true)}
              user={null}
            />
            <LandingListingPreview onAuth={() => setShowAuth(true)} />
            <MissionSection />
            <ImpactSection />
          </main>
          <Footer
            onPrivacy={() => setShowPrivacy(true)}
            onTerms={() => setShowTerms(true)}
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
        </AuthProvider>
      </ToastProvider>
    </ErrorBoundary>
  );
}
