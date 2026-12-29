import { lazy, Suspense, useState } from 'react';
import ListingsCatalog from '../listings/ListingsCatalog';
import ListingForm from '../listings/ListingForm';
import MyListingsView from './MyListingsView';
import ClaimedItemsView from './ClaimedItemsView';
import ImpactView from './ImpactView';
import SettingsView from './SettingsView';
import InboxView from '../chat/InboxView';
import NotificationBell from '../chat/NotificationBell';
import Hero from '../landing/Hero';
import HowItWorksSection from '../landing/HowItWorksSection';
import MissionSection from '../landing/MissionSection';
import ImpactSection from '../landing/ImpactSection';
import Footer from '../landing/Footer';
import Modal from '../../components/Modal';
import {
  IconAward,
  IconBox,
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
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-5 h-5" aria-hidden="true">
          <path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z" strokeLinecap="round" strokeLinejoin="round" />
          <polyline points="9 22 9 12 15 12 15 22" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ),
    },
    ...(isDonor
      ? [{ id: 'mylistings', label: 'My Listings', icon: <IconBox className="w-5 h-5" /> }]
      : []),
    ...(isRecipient
      ? [{ id: 'claimed', label: 'Claimed', icon: <IconBox className="w-5 h-5" /> }]
      : []),
    {
      id: 'messages',
      label: 'Messages',
      icon: <IconMsg className="w-5 h-5" />,
      badge: unreadMessages > 0 ? unreadMessages : null,
    },
    { id: 'impact', label: 'Impact', icon: <IconAward className="w-5 h-5" /> },
    ...(isAdmin
      ? [{ id: 'admin', label: 'Moderation', icon: <IconShield className="w-5 h-5" /> }]
      : []),
    {
      id: 'settings',
      label: 'Settings',
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-5 h-5" aria-hidden="true">
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ),
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-64 bg-white border-r border-slate-100 fixed top-0 left-0 h-full z-30 shadow-xs">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2.5">
          <img src="/eqovely.png" alt="Eqovely" className="h-7 w-auto" />
          <div>
            <span className="text-[18px] font-black text-blue-600 tracking-tight block leading-none">
              Eqovely
            </span>
            <span className="text-[10px] text-slate-400">Surplus to Purpose</span>
          </div>
        </div>

        <div className="px-4 py-3.5 border-b border-slate-100 flex items-center gap-3">
          {safeAvatar ? (
            <img src={safeAvatar} alt="Profile" className="w-10 h-10 rounded-full object-cover border border-slate-200 shrink-0" />
          ) : (
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-white font-bold text-[13px] shrink-0">
              {initials}
            </div>
          )}
          <div className="min-w-0">
            <p className="text-[13px] font-bold text-slate-900 truncate">
              {user?.username || user?.org_name || 'Member'}
            </p>
            <p className="text-[10px] text-slate-500 truncate">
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
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] font-medium transition-all ${
                dashView === item.id
                  ? 'bg-blue-50 text-blue-700 font-semibold'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
              {item.badge && (
                <span className="ml-auto min-w-5 h-5 px-1 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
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
              className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 rounded-xl text-[13px] shadow-sm"
            >
              <IconPlus /> Post an Item
            </button>
          </div>
        )}

        <div className="px-4 pb-2">
          <button
            type="button"
            onClick={() => setShowPublicPreview(true)}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-[13px] font-medium text-slate-500 hover:bg-blue-50 hover:text-blue-600"
          >
            <IconGlobe className="w-4 h-4" /> View Public Site
          </button>
        </div>

        <div className="px-4 pb-4 pt-2 border-t border-slate-100">
          <button
            type="button"
            onClick={() => setShowSignOutConfirm(true)}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-[13px] font-medium text-slate-500 hover:bg-red-50 hover:text-red-600"
          >
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main content area with persistent top utility bar (includes NotificationBell!) */}
      <div className="flex-1 md:ml-64 flex flex-col min-h-screen pb-20 md:pb-8">
        <header className="sticky top-0 z-20 bg-white/90 backdrop-blur border-b border-slate-100 px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 md:hidden">
            <img src="/eqovely.png" alt="Eqovely" className="h-6 w-auto" />
            <span className="font-black text-blue-600 text-[16px]">Eqovely</span>
          </div>
          <div className="hidden md:block text-[13px] font-semibold text-slate-500 capitalize">
            {dashView === 'feed'
              ? 'Surplus Marketplace'
              : dashView === 'post'
              ? 'Post Surplus Item'
              : dashView === 'mylistings'
              ? 'My Listings'
              : dashView === 'claimed'
              ? 'Claimed Items'
              : dashView === 'admin'
              ? 'Admin Moderation'
              : dashView}
          </div>

          <div className="flex items-center gap-2">
            {isDonor && dashView !== 'post' && (
              <button
                type="button"
                onClick={() => setDashView('post')}
                className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-[12px] font-semibold px-3 py-2 rounded-xl shadow-xs"
              >
                <IconPlus className="w-3.5 h-3.5" /> Post
              </button>
            )}
            <NotificationBell user={user} onNavigate={setDashView} />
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
              <h1 className="text-[22px] font-bold text-slate-900 mb-1">Post an Item</h1>
              <p className="text-[13px] text-slate-500 mb-6">
                List your surplus resources for verified transfer.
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

          {dashView === 'impact' && (
            <ImpactView
              user={user}
              isDonor={isDonor}
              isRecipient={isRecipient}
              refreshTrigger={refreshTrigger}
            />
          )}

          {dashView === 'admin' && (
            <Suspense
              fallback={
                <div className="py-12 flex justify-center text-slate-400">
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
      </div>

      {/* Mobile Bottom Nav — all key tabs reachable including Impact & Admin */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 left-0 right-0 z-40 md:hidden bg-white border-t border-slate-100 flex items-center justify-around px-1 py-1.5 shadow-lg overflow-x-auto"
      >
        {navItems.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setDashView(item.id)}
            aria-current={dashView === item.id ? 'page' : undefined}
            className={`relative flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-lg min-w-[54px] transition-colors ${
              dashView === item.id ? 'text-blue-600' : 'text-slate-400 hover:text-slate-700'
            }`}
          >
            {item.icon}
            <span className="text-[10px] font-medium truncate max-w-[60px]">{item.label}</span>
            {item.badge && (
              <span className="absolute top-0 right-1.5 w-3.5 h-3.5 bg-red-500 text-white text-[8px] font-bold rounded-full flex items-center justify-center">
                {item.badge}
              </span>
            )}
          </button>
        ))}
      </nav>

      {/* Public Landing Preview Overlay */}
      {showPublicPreview && (
        <div className="fixed inset-0 z-[150] bg-white overflow-y-auto">
          <div className="sticky top-0 z-10 bg-white/95 backdrop-blur border-b border-slate-100 flex items-center justify-between px-5 py-3 shadow-xs">
            <div className="flex items-center gap-2">
              <img src="/eqovely.png" alt="Eqovely" className="h-6 w-auto" />
              <span className="text-[15px] font-black text-blue-600">Eqovely</span>
              <span className="text-[11px] text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">
                Public View
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShowPublicPreview(false)}
              className="bg-slate-900 hover:bg-slate-700 text-white text-[13px] font-semibold px-4 py-2 rounded-xl"
            >
              ← Back to Dashboard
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
          <MissionSection />
          <ImpactSection />
          <Footer
            onPrivacy={onOpenPrivacy}
            onTerms={onOpenTerms}
            onContact={onOpenContact}
          />
        </div>
      )}

      {/* Sign out confirmation modal */}
      {showSignOutConfirm && (
        <Modal open onClose={() => setShowSignOutConfirm(false)} labelledBy="signout-title" className="w-full max-w-sm">
          <div className="bg-white rounded-3xl shadow-2xl p-6 text-center">
            <h1 id="signout-title" className="text-[18px] font-bold text-slate-900 mb-2">
              Sign out of Eqovely?
            </h1>
            <p className="text-[13px] text-slate-500 mb-6">
              You can sign back in anytime with your email and password.
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                autoFocus
                onClick={() => setShowSignOutConfirm(false)}
                className="flex-1 py-3 text-[14px] font-semibold text-slate-700 border border-slate-200 rounded-xl hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowSignOutConfirm(false);
                  onSignOut();
                }}
                className="flex-1 py-3 text-[14px] font-semibold text-white bg-red-600 hover:bg-red-700 rounded-xl"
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
