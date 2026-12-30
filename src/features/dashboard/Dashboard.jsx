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
  IconEmail,
  IconGlobe,
  IconLoader,
  IconMsg,
  IconPlus,
  IconShield,
} from '../../components/Icons';
import { toSafeImageUrl } from '../../lib/security';

const AdminModerationView = lazy(() => import('../admin/AdminModerationView'));

export default function Dashboard({
  user,
  isAdmin,
  isDonor,
  isRecipient,
  dashView,
  setDashView,
  onSignOut,
  onProfileUpdated,
  onOpenPrivacy,
  onOpenTerms,
  onOpenSafety,
  onOpenContact,
  deepLinkListingId,
  onClearDeepLink,
}) {
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [allListings, setAllListings] = useState([]);
  const [activeChatListing, setActiveChatListing] = useState(null);
  const [unreadMessages, setUnreadMessages] = useState(0);
  const [showPublicPreview, setShowPublicPreview] = useState(false);
  const [showSignOutConfirm, setShowSignOutConfirm] = useState(false);

  // Keep live unread message count fresh across ALL dashboard tabs (even before opening Inbox)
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

  const triggerRefresh = () => setRefreshTrigger((n) => n + 1);
  const initials = (user?.username || user?.org_name || user?.email || 'U')
    .slice(0, 2)
    .toUpperCase();
  const safeAvatar = toSafeImageUrl(user?.avatar_url);

  const handleOpenChat = (listing) => {
    setActiveChatListing(listing);
    setDashView('messages');
  };

  const navItems = [
    {
      id: 'feed',
      label: 'Browse',
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-[18px] h-[18px]" aria-hidden="true">
          <path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z" strokeLinecap="round" strokeLinejoin="round" />
          <polyline points="9 22 9 12 15 12 15 22" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ),
    },
    ...(isDonor
      ? [{ id: 'mylistings', label: 'My Listings', icon: <IconBox className="w-[18px] h-[18px]" /> }]
      : []),
    ...(isRecipient
      ? [{ id: 'claimed', label: 'Claimed', icon: <IconBox className="w-[18px] h-[18px]" /> }]
      : []),
    {
      id: 'messages',
      label: 'Messages',
      icon: <IconMsg className="w-[18px] h-[18px]" />,
      badge: unreadMessages > 0 ? unreadMessages : null,
    },
    ...(isAdmin
      ? [{ id: 'admin', label: 'Admin', icon: <IconShield className="w-[18px] h-[18px]" /> }]
      : []),
    {
      id: 'settings',
      label: 'Settings',
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-[18px] h-[18px]" aria-hidden="true">
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ),
    },
  ];

  return (
    <div className="min-h-screen bg-[#F6F7F4] flex text-[#10201B]">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-64 bg-white border-r border-[#DCE3DF] fixed top-0 left-0 h-full z-30">
        <div className="px-5 py-4 border-b border-[#EDF2EF] flex items-center gap-2.5">
          <BrandLogo size={30} />
          <span className="font-display text-[18px] font-extrabold text-[#10201B] tracking-tight">
            Eqovely
          </span>
        </div>

        <div className="px-4 py-3.5 border-b border-[#EDF2EF] flex items-center gap-3">
          {safeAvatar ? (
            <img src={safeAvatar} alt="Profile" className="w-9 h-9 rounded-lg object-cover border border-[#DCE3DF] shrink-0" />
          ) : (
            <div className="w-9 h-9 rounded-lg bg-[#0B4F3F] flex items-center justify-center text-white font-display font-bold text-[13px] shrink-0">
              {initials}
            </div>
          )}
          <div className="min-w-0">
            <p className="text-[13px] font-bold text-[#10201B] truncate">
              {user?.username || user?.org_name || 'Member'}
            </p>
            <p className="text-[11px] text-[#465B54] truncate">
              {isAdmin ? 'Administrator' : user?.account_type || 'Member'}
            </p>
          </div>
        </div>

        <nav aria-label="Dashboard navigation" className="flex-1 py-3 px-3 space-y-0.5 overflow-y-auto">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setDashView(item.id)}
              aria-current={dashView === item.id ? 'page' : undefined}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13.5px] font-medium transition-colors ${
                dashView === item.id
                  ? 'bg-[#0B4F3F] text-white font-semibold'
                  : 'text-[#465B54] hover:bg-[#EBF3F0] hover:text-[#0B4F3F]'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
              {item.badge && (
                <span className="ml-auto min-w-5 h-5 px-1 bg-[#F59E0B] text-[#10201B] text-[10px] font-bold rounded-full flex items-center justify-center">
                  {item.badge > 9 ? '9+' : item.badge}
                </span>
              )}
            </button>
          ))}
        </nav>

        {isDonor && (
          <div className="px-4 pb-3">
            <button
              type="button"
              onClick={() => setDashView('post')}
              className="w-full flex items-center justify-center gap-2 bg-[#F59E0B] hover:bg-[#D97706] text-[#10201B] font-semibold py-2.5 rounded-xl text-[13px] transition-colors"
            >
              <IconPlus /> Post Surplus
            </button>
          </div>
        )}

        <div className="px-4 pb-2 space-y-0.5">
          <button
            type="button"
            onClick={() => setShowPublicPreview(true)}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-[13px] font-medium text-[#465B54] hover:bg-[#EBF3F0] hover:text-[#0B4F3F]"
          >
            <IconGlobe className="w-4 h-4" /> Public Site
          </button>
          {onOpenSafety && (
            <button
              type="button"
              onClick={onOpenSafety}
              className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-[13px] font-medium text-[#465B54] hover:bg-[#EBF3F0] hover:text-[#0B4F3F]"
            >
              <IconShield className="w-4 h-4" /> Safety Policy
            </button>
          )}
          <a
            href="mailto:eqovely@gmail.com?subject=Eqovely%20Feedback"
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-[12.5px] font-medium text-[#465B54] hover:bg-[#EBF3F0] hover:text-[#0B4F3F]"
          >
            <IconEmail className="w-4 h-4" /> Feedback: eqovely@gmail.com
          </a>
        </div>

        <div className="px-4 pb-4 pt-2 border-t border-[#EDF2EF]">
          <button
            type="button"
            onClick={() => setShowSignOutConfirm(true)}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-[13px] font-medium text-[#465B54] hover:bg-rose-50 hover:text-rose-700"
          >
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 md:ml-64 flex flex-col min-h-screen pb-20 md:pb-8">
        <header className="sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-[#DCE3DF] px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 md:hidden">
            <BrandLogo size={26} />
            <span className="font-display font-extrabold text-[#10201B] text-[16px]">Eqovely</span>
          </div>
          <div className="hidden md:block text-[13.5px] font-semibold text-[#465B54] capitalize">
            {dashView === 'feed'
              ? 'Surplus Marketplace'
              : dashView === 'post'
              ? 'Publish Surplus Item'
              : dashView === 'mylistings'
              ? 'My Listings'
              : dashView === 'claimed'
              ? 'Claimed Items'
              : dashView === 'admin'
              ? 'Admin Console (Private)'
              : dashView}
          </div>

          <div className="flex items-center gap-2">
            {isDonor && dashView !== 'post' && (
              <button
                type="button"
                onClick={() => setDashView('post')}
                className="flex items-center gap-1.5 bg-[#0B4F3F] hover:bg-[#083A2E] text-white text-[12.5px] font-semibold px-3 py-1.5 rounded-lg"
              >
                <IconPlus className="w-3.5 h-3.5" /> Post
              </button>
            )}
            <NotificationBell user={user} isDonor={isDonor} onNavigate={setDashView} />
          </div>
        </header>

        <main id="main-content" className="flex-1 px-4 sm:px-6 py-6 max-w-6xl w-full mx-auto">
          {dashView === 'feed' && (
            <ListingsCatalog
              user={user}
              isAdmin={isAdmin}
              isDonor={isDonor}
              refreshTrigger={refreshTrigger}
              deepLinkListingId={deepLinkListingId}
              onClearDeepLink={onClearDeepLink}
              onOpenChat={handleOpenChat}
              onListingsLoaded={setAllListings}
              onRefresh={triggerRefresh}
              onPostItem={() => setDashView('post')}
            />
          )}

          {dashView === 'post' && (
            <div>
              <h1 className="font-display text-[24px] font-bold text-[#141619] mb-1">
                Publish Surplus Item
              </h1>
              <p className="text-[13.5px] text-[#596470] mb-6">
                List safe, durable surplus resources for verified in-person handoff.
              </p>
              <ListingForm
                user={user}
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

          {dashView === 'messages' && (
            <InboxView
              user={user}
              allListings={allListings}
              autoOpenListing={activeChatListing}
              onAutoOpenHandled={() => setActiveChatListing(null)}
              onUnreadCountChange={setUnreadMessages}
            />
          )}

          {dashView === 'admin' && (
            <Suspense
              fallback={
                <div className="py-12 flex justify-center text-[#596470]">
                  <IconLoader className="w-6 h-6" />
                </div>
              }
            >
              <AdminModerationView isAdmin={isAdmin} />
            </Suspense>
          )}

          {dashView === 'settings' && (
            <SettingsView
              user={user}
              onProfileUpdated={onProfileUpdated}
              onAccountDeleted={onSignOut}
            />
          )}
        </main>

        <footer className="px-4 sm:px-6 py-4 max-w-6xl w-full mx-auto border-t border-[#DCE3DF] text-[12px] text-[#465B54] flex flex-wrap items-center justify-between gap-2">
          <span>Eqovely Nonprofit Platform</span>
          <span>
            Have feedback? Contact{' '}
            <a href="mailto:eqovely@gmail.com?subject=Eqovely%20Feedback" className="font-semibold text-[#0B4F3F] underline">
              eqovely@gmail.com
            </a>
          </span>
        </footer>
      </div>

      {/* Mobile Bottom Nav */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 left-0 right-0 z-40 md:hidden bg-white border-t border-[#DCE3DF] flex items-center justify-around px-1 py-1.5 overflow-x-auto"
      >
        {navItems.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setDashView(item.id)}
            aria-current={dashView === item.id ? 'page' : undefined}
            className={`relative flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-lg min-w-[54px] transition-colors ${
              dashView === item.id ? 'text-[#0B4F3F] font-semibold' : 'text-[#465B54]'
            }`}
          >
            {item.icon}
            <span className="text-[10px] truncate max-w-[60px]">{item.label}</span>
            {item.badge && (
              <span className="absolute top-0 right-1.5 w-3.5 h-3.5 bg-[#F59E0B] text-[#10201B] text-[8px] font-bold rounded-full flex items-center justify-center">
                {item.badge}
              </span>
            )}
          </button>
        ))}
      </nav>

      {/* Public Site Preview Overlay */}
      {showPublicPreview && (
        <div className="fixed inset-0 z-[150] bg-[#F6F7F4] overflow-y-auto">
          <div className="sticky top-0 z-10 bg-white/95 backdrop-blur border-b border-[#DCE3DF] flex items-center justify-between px-5 py-3">
            <div className="flex items-center gap-2">
              <BrandLogo size={26} />
              <span className="font-display text-[16px] font-extrabold text-[#10201B]">Eqovely</span>
              <span className="text-[11px] text-[#0B4F3F] bg-[#EBF3F0] px-2 py-0.5 rounded font-medium">
                Public View
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShowPublicPreview(false)}
              className="bg-[#0B4F3F] hover:bg-[#083A2E] text-white text-[13px] font-semibold px-4 py-2 rounded-lg"
            >
              Back to Dashboard
            </button>
          </div>
          <Hero
            onBrowse={() => setShowPublicPreview(false)}
            onDonate={() => {
              setShowPublicPreview(false);
              if (isDonor) setDashView('post');
            }}
          />
          <HowItWorksSection
            onBrowse={() => setShowPublicPreview(false)}
            onDonate={() => {
              setShowPublicPreview(false);
              if (isDonor) setDashView('post');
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
          <div className="bg-white rounded-2xl border border-[#DDE2E7] shadow-2xl p-6 text-center">
            <h1 id="signout-title" className="text-[18px] font-bold text-[#141619] mb-2">
              Sign out of Eqovely?
            </h1>
            <p className="text-[13px] text-[#596470] mb-6">
              You can sign back in anytime with your email and password.
            </p>
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setShowSignOutConfirm(false)}
                className="flex-1 py-2.5 text-[13.5px] font-semibold text-[#10201B] border border-[#DCE3DF] rounded-lg hover:bg-[#F6F7F4]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowSignOutConfirm(false);
                  onSignOut();
                }}
                className="flex-1 py-2.5 text-[13.5px] font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg"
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
