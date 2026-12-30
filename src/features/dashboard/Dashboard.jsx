import { lazy, Suspense, useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import ListingsCatalog from '../listings/ListingsCatalog';
import ListingForm from '../listings/ListingForm';
import MyListingsView from './MyListingsView';
import ClaimedItemsView from './ClaimedItemsView';
import SettingsView from './SettingsView';
import InboxView from '../chat/InboxView';
import NotificationBell from '../chat/NotificationBell';
import Hero from '../landing/Hero';
import HowItWorksSection from '../landing/HowItWorksSection';
import MissionSection from '../landing/MissionSection';
import Footer from '../landing/Footer';
import Modal from '../../components/Modal';
import BrandLogo from '../../components/BrandLogo';
import {
  IconBox,
  IconCheck,
  IconEmail,
  IconGlobe,
  IconLoader,
  IconMsg,
  IconPlus,
  IconShare,
  IconShield,
} from '../../components/Icons';
import { toSafeImageUrl } from '../../lib/security';
import { copyToClipboard } from '../../lib/format';
import { invalidateCatalogCache } from '../../lib/catalogCache';
import { useToast } from '../../contexts/ToastContext';

const AdminModerationView = lazy(() => import('../admin/AdminModerationView'));

export default function Dashboard({
  user,
  isAdmin,
  isDonor,
  dashView,
  setDashView,
  onSignOut,
  onProfileUpdated,
  onRefreshProfile,
  onOpenPrivacy,
  onOpenTerms,
  onOpenSafety,
  onOpenContact,
  deepLinkListingId,
  onClearDeepLink,
  initialLocation = '',
  onClearInitialLocation,
}) {
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [allListings, setAllListings] = useState([]);
  const [activeChatListing, setActiveChatListing] = useState(null);
  const [unreadMessages, setUnreadMessages] = useState(0);
  const [showPublicPreview, setShowPublicPreview] = useState(false);
  const [showSignOutConfirm, setShowSignOutConfirm] = useState(false);
  const showToast = useToast();

  const handleSharePlatform = async () => {
    const shareUrl = window.location.origin;
    const sharePayload = {
      title: 'Eqovely — Free Surplus Marketplace',
      text: 'Give or claim usable laptops, furniture, books, and supplies 100% free with verified 6-digit PIN handoff.',
      url: shareUrl,
    };
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share(sharePayload);
        return;
      } catch (err) {
        if (err?.name === 'AbortError') return;
        // Fallback to clipboard
      }
    }
    const copied = await copyToClipboard(shareUrl);
    showToast(
      copied
        ? 'Eqovely link copied — share it with schools, friends, or donors!'
        : 'Could not copy link automatically. Copy the URL from your browser address bar.',
      copied ? 'success' : 'error'
    );
  };

  useEffect(() => {
    if (!showPublicPreview) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setShowPublicPreview(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showPublicPreview]);

  useEffect(() => {
    if (!user?.id) return;
    let active = true;

    const refreshUnread = async () => {
      const { data } = await supabase
        .from('messages')
        .select('id,listing_id,sender_id,read_by')
        .eq('receiver_id', user.id)
        .order('created_at', { ascending: false })
        .limit(150);

      if (!active || !data) return;
      const unreadThreads = new Set();
      for (const m of data) {
        if (!(Array.isArray(m.read_by) && m.read_by.includes(user.id))) {
          unreadThreads.add(`${m.listing_id}::${m.sender_id}`);
        }
      }
      setUnreadMessages(unreadThreads.size);
    };

    refreshUnread();

    const channel = supabase
      .channel(`unread-msgs-${user.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'messages',
          filter: `receiver_id=eq.${user.id}`,
        },
        () => {
          refreshUnread();
        }
      )
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [user?.id]);

  const triggerRefresh = () => {
    invalidateCatalogCache();
    setRefreshTrigger((n) => n + 1);
    onRefreshProfile?.();
  };
  const initials = (user?.username || user?.org_name || user?.email || 'U')
    .slice(0, 2)
    .toUpperCase();
  const safeAvatar = toSafeImageUrl(user?.avatar_url);
  const isMessagesView = dashView === 'messages';

  const handleOpenChat = (listing) => {
    setActiveChatListing(listing);
    setDashView('messages');
  };

  const navItems = [
    {
      id: 'feed',
      label: 'Marketplace',
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-[17px] h-[17px]" aria-hidden="true">
          <path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z" strokeLinecap="round" strokeLinejoin="round" />
          <polyline points="9 22 9 12 15 12 15 22" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ),
    },
    {
      id: 'mylistings',
      label: 'My Listings',
      icon: <IconBox className="w-[17px] h-[17px]" />,
    },
    {
      id: 'claimed',
      label: 'Claimed',
      icon: <IconCheck className="w-[17px] h-[17px]" />,
    },
    {
      id: 'messages',
      label: 'Messages',
      icon: <IconMsg className="w-[17px] h-[17px]" />,
      badge: unreadMessages > 0 ? unreadMessages : null,
    },
    ...(isAdmin
      ? [{ id: 'admin', label: 'Admin', icon: <IconShield className="w-[17px] h-[17px]" /> }]
      : []),
    {
      id: 'settings',
      label: 'Settings',
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-[17px] h-[17px]" aria-hidden="true">
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ),
    },
  ];

  return (
    <div className="min-h-screen bg-[#F7F8F9] flex text-[#111827]">
      {/* Slim Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-56 bg-white border-r border-[#E5E7EB] fixed top-0 left-0 h-full z-30">
        <div className="px-4 h-14 border-b border-[#E5E7EB] flex items-center gap-2">
          <BrandLogo size={26} />
          <span className="font-display text-[16.5px] font-bold text-[#111827] tracking-tight">
            Eqovely
          </span>
        </div>

        <div className="px-3.5 py-3 border-b border-[#F3F4F6] flex items-center gap-2.5">
          {safeAvatar ? (
            <img src={safeAvatar} alt="Profile" className="w-8 h-8 rounded-lg object-cover border border-[#E5E7EB] shrink-0" />
          ) : (
            <div className="w-8 h-8 rounded-lg bg-[#111827] flex items-center justify-center text-white font-semibold text-[12px] shrink-0">
              {initials}
            </div>
          )}
          <div className="min-w-0">
            <p className="text-[12.5px] font-semibold text-[#111827] truncate">
              {user?.username || user?.org_name || 'Member'}
            </p>
            <p className="text-[11px] text-[#6B7280] truncate">
              {isAdmin ? 'Admin' : user?.account_type || 'Member'}
            </p>
            <p className="text-[10.5px] font-medium text-[#374151] mt-0.5 tabular-nums">
              {user?.transfers_completed || 0} verified {(user?.transfers_completed || 0) === 1 ? 'handoff' : 'handoffs'}
            </p>
          </div>
        </div>

        <nav aria-label="Dashboard navigation" className="flex-1 py-2.5 px-2.5 space-y-0.5 overflow-y-auto">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setDashView(item.id)}
              aria-current={dashView === item.id ? 'page' : undefined}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] transition-colors ${
                dashView === item.id
                  ? 'bg-[#111827] text-white font-semibold'
                  : 'text-[#4B5563] hover:bg-[#F3F4F6] hover:text-[#111827] font-medium'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
              {item.badge && (
                <span
                  className={`ml-auto min-w-5 h-5 px-1 text-[10px] font-bold rounded-full flex items-center justify-center ${
                    dashView === item.id
                      ? 'bg-white text-[#111827]'
                      : 'bg-[#111827] text-white'
                  }`}
                >
                  {item.badge > 9 ? '9+' : item.badge}
                </span>
              )}
            </button>
          ))}
        </nav>

        <div className="px-3 pb-2.5">
          <button
            type="button"
            onClick={() => setDashView('post')}
            className="w-full flex items-center justify-center gap-1.5 bg-[#111827] hover:bg-[#1F2937] text-white font-semibold py-2 rounded-lg text-[12.5px] transition-colors"
          >
            <IconPlus className="w-3.5 h-3.5" /> Post Item Free
          </button>
        </div>

        <div className="px-2.5 pb-2 space-y-0.5">
          <button
            type="button"
            onClick={() => setShowPublicPreview(true)}
            className="w-full flex items-center gap-2 px-3 py-1.5 rounded-lg text-[12.5px] font-medium text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#111827]"
          >
            <IconGlobe className="w-3.5 h-3.5" /> Public Site
          </button>
          {onOpenSafety && (
            <button
              type="button"
              onClick={onOpenSafety}
              className="w-full flex items-center gap-2 px-3 py-1.5 rounded-lg text-[12.5px] font-medium text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#111827]"
            >
              <IconShield className="w-3.5 h-3.5" /> Safety Policy
            </button>
          )}
          <button
            type="button"
            onClick={handleSharePlatform}
            className="w-full flex items-center gap-2 px-3 py-1.5 rounded-lg text-[12.5px] font-medium text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#111827]"
          >
            <IconShare className="w-3.5 h-3.5" /> Share Eqovely
          </button>
          <a
            href="mailto:eqovely@gmail.com?subject=Eqovely%20Feedback"
            className="w-full flex items-center gap-2 px-3 py-1.5 rounded-lg text-[12px] font-medium text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#111827]"
          >
            <IconEmail className="w-3.5 h-3.5" /> Feedback
          </a>
        </div>

        <div className="px-2.5 pb-3 pt-2 border-t border-[#F3F4F6]">
          <button
            type="button"
            onClick={() => setShowSignOutConfirm(true)}
            className="w-full flex items-center gap-2 px-3 py-1.5 rounded-lg text-[12.5px] font-medium text-[#6B7280] hover:bg-red-50 hover:text-red-600"
          >
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main workspace */}
      <div
        className={`flex-1 md:ml-56 flex flex-col min-w-0 ${
          isMessagesView ? 'h-[100dvh] overflow-hidden' : 'min-h-screen pb-16 md:pb-6'
        }`}
      >
        <header className="sticky top-0 z-20 bg-white border-b border-[#E5E7EB] px-4 sm:px-6 h-14 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 md:hidden">
            <BrandLogo size={24} />
            <span className="font-display font-bold text-[#111827] text-[15px]">Eqovely</span>
          </div>
          <div className="hidden md:block text-[13px] font-semibold text-[#4B5563]">
            {dashView === 'feed'
              ? 'Surplus Marketplace'
              : dashView === 'post'
              ? 'Post Surplus Item'
              : dashView === 'mylistings'
              ? 'My Listings'
              : dashView === 'claimed'
              ? 'Claimed Items'
              : dashView === 'messages'
              ? 'Messages'
              : dashView === 'admin'
              ? 'Admin Console (Private)'
              : 'Settings'}
          </div>

          <div className="flex items-center gap-2">
            {dashView !== 'post' && (
              <button
                type="button"
                onClick={() => setDashView('post')}
                className="flex items-center gap-1.5 bg-[#111827] hover:bg-[#1F2937] text-white text-[12.5px] font-semibold px-3 py-1.5 rounded-lg transition-colors"
              >
                <IconPlus className="w-3.5 h-3.5" /> Post
              </button>
            )}
            <NotificationBell user={user} isDonor={isDonor} onNavigate={setDashView} />
          </div>
        </header>

        {/* Full-screen edge-to-edge layout when in Messages; crisp max-w-7xl workspace otherwise */}
        {isMessagesView ? (
          <main id="main-content" className="flex-1 min-h-0 w-full pb-14 md:pb-0">
            <InboxView
              user={user}
              allListings={allListings}
              autoOpenListing={activeChatListing}
              onAutoOpenHandled={() => setActiveChatListing(null)}
              onUnreadCountChange={setUnreadMessages}
            />
          </main>
        ) : (
          <>
            <main id="main-content" className="flex-1 px-4 sm:px-6 py-5 max-w-7xl w-full mx-auto">
              {dashView === 'feed' && (
                <ListingsCatalog
                  user={user}
                  isAdmin={isAdmin}
                  isDonor={isDonor}
                  refreshTrigger={refreshTrigger}
                  deepLinkListingId={deepLinkListingId}
                  onClearDeepLink={onClearDeepLink}
                  initialLocation={initialLocation}
                  onClearInitialLocation={onClearInitialLocation}
                  onOpenChat={handleOpenChat}
                  onListingsLoaded={setAllListings}
                  onRefresh={triggerRefresh}
                  onPostItem={() => setDashView('post')}
                />
              )}

              {dashView === 'post' && (
                <div>
                  <h1 className="font-display text-[20px] font-bold text-[#111827] mb-0.5">
                    Post Surplus Item
                  </h1>
                  <p className="text-[13px] text-[#6B7280] mb-5">
                    List safe, durable surplus resources for verified in-person handoff.
                  </p>
                  <ListingForm
                    user={user}
                    initialLocation={initialLocation}
                    onSuccess={() => {
                      triggerRefresh();
                      setDashView('mylistings');
                    }}
                  />
                </div>
              )}

              {dashView === 'mylistings' && (
                <MyListingsView
                  user={user}
                  refreshTrigger={refreshTrigger}
                  onRefresh={triggerRefresh}
                  onPostNew={() => setDashView('post')}
                  onOpenChat={handleOpenChat}
                />
              )}

              {dashView === 'claimed' && (
                <ClaimedItemsView
                  user={user}
                  refreshTrigger={refreshTrigger}
                  onRefresh={triggerRefresh}
                  onBrowse={() => setDashView('feed')}
                  onOpenChat={handleOpenChat}
                />
              )}

              {dashView === 'admin' && (
                <Suspense
                  fallback={
                    <div className="py-12 flex justify-center text-[#6B7280]">
                      <IconLoader className="w-6 h-6" />
                    </div>
                  }
                >
                  <AdminModerationView isAdmin={isAdmin} onRefresh={triggerRefresh} />
                </Suspense>
              )}

              {dashView === 'settings' && (
                <SettingsView
                  user={user}
                  onProfileUpdated={onProfileUpdated}
                />
              )}
            </main>

            <footer className="px-4 sm:px-6 py-3.5 max-w-7xl w-full mx-auto border-t border-[#E5E7EB] text-[12px] text-[#6B7280] flex flex-wrap items-center justify-between gap-2">
              <span>Eqovely Free Surplus Marketplace</span>
              <span>
                Feedback? Email{' '}
                <a href="mailto:eqovely@gmail.com?subject=Eqovely%20Feedback" className="font-semibold text-[#111827] hover:underline">
                  eqovely@gmail.com
                </a>
              </span>
            </footer>
          </>
        )}
      </div>

      {/* Mobile Bottom Nav */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 left-0 right-0 z-40 md:hidden bg-white border-t border-[#E5E7EB] flex items-center justify-around px-1 py-1.5 h-14"
      >
        {navItems.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setDashView(item.id)}
            aria-current={dashView === item.id ? 'page' : undefined}
            className={`relative flex flex-col items-center gap-0.5 px-2 py-1 rounded-lg min-w-[48px] transition-colors ${
              dashView === item.id ? 'text-[#111827] font-semibold' : 'text-[#6B7280]'
            }`}
          >
            {item.icon}
            <span className="text-[10px] truncate max-w-[58px]">{item.label}</span>
            {item.badge && (
              <span className="absolute top-0 right-1 min-w-4 h-4 px-0.5 bg-[#111827] text-white text-[8px] font-bold rounded-full flex items-center justify-center">
                {item.badge > 9 ? '9+' : item.badge}
              </span>
            )}
          </button>
        ))}
      </nav>

      {/* Public Site Preview Overlay */}
      {showPublicPreview && (
        <div className="fixed inset-0 z-[150] bg-[#F7F8F9] overflow-y-auto">
          <div className="sticky top-0 z-10 bg-white border-b border-[#E5E7EB] flex items-center justify-between px-5 h-14">
            <div className="flex items-center gap-2">
              <BrandLogo size={24} />
              <span className="font-display text-[15.5px] font-bold text-[#111827]">Eqovely</span>
              <span className="text-[11px] text-[#374151] bg-[#F3F4F6] border border-[#E5E7EB] px-2 py-0.5 rounded font-medium">
                Public View
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShowPublicPreview(false)}
              className="bg-[#111827] hover:bg-[#1F2937] text-white text-[12.5px] font-semibold px-3.5 py-1.5 rounded-lg"
            >
              Back to Dashboard
            </button>
          </div>
          <Hero
            onBrowse={() => setShowPublicPreview(false)}
            onDonate={() => {
              setShowPublicPreview(false);
              setDashView('post');
            }}
          />
          <HowItWorksSection
            onBrowse={() => setShowPublicPreview(false)}
            onDonate={() => {
              setShowPublicPreview(false);
              setDashView('post');
            }}
            onAuth={() => setShowPublicPreview(false)}
            user={user}
          />
          <MissionSection onSafety={onOpenSafety} />
          <Footer
            onPrivacy={onOpenPrivacy}
            onTerms={onOpenTerms}
            onSafety={onOpenSafety}
            onContact={onOpenContact}
          />
        </div>
      )}

      {/* Sign out confirmation modal */}
      {showSignOutConfirm && (
        <Modal open onClose={() => setShowSignOutConfirm(false)} labelledBy="signout-title" className="w-full max-w-sm">
          <div className="bg-white rounded-2xl border border-[#E5E7EB] shadow-2xl p-6 text-center">
            <h1 id="signout-title" className="text-[16.5px] font-bold text-[#111827] mb-1.5">
              Sign out of Eqovely?
            </h1>
            <p className="text-[13px] text-[#6B7280] mb-5">
              You can sign back in anytime with your email and password.
            </p>
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setShowSignOutConfirm(false)}
                className="flex-1 py-2 text-[13px] font-semibold text-[#111827] border border-[#D1D5DB] rounded-lg hover:bg-[#F3F4F6]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowSignOutConfirm(false);
                  invalidateCatalogCache();
                  onSignOut();
                }}
                className="flex-1 py-2 text-[13px] font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg"
              >
                Sign Out
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
