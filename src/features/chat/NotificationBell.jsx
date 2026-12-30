import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { IconBell, IconBox, IconCheck, IconLoader, IconX } from '../../components/Icons';
import { timeAgo } from '../../lib/format';

export default function NotificationBell({ user, isDonor = false, onNavigate }) {
  const [open, setOpen] = useState(false);
  const [notifs, setNotifs] = useState([]);
  const [loading, setLoading] = useState(false);
  const wrapperRef = useRef(null);

  const loadNotifications = useCallback(async () => {
    if (!user?.id) return;
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('notifications')
        .select('id,type,message,listing_id,read,created_at')
        .eq('recipient_id', user.id)
        .order('created_at', { ascending: false })
        .limit(25);
      if (!error) setNotifs(data || []);
    } catch {
      // Ignore transient notification fetch failures
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    if (!user?.id) return;
    loadNotifications();

    const channel = supabase
      .channel(`notifs-${user.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `recipient_id=eq.${user.id}`,
        },
        (payload) => {
          if (payload.new) {
            setNotifs((prev) => [payload.new, ...prev.filter((n) => n.id !== payload.new.id)]);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user?.id, loadNotifications]);

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const markRead = async (id) => {
    setNotifs((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    try {
      await supabase.from('notifications').update({ read: true }).eq('id', id);
    } catch {
      // Ignore transient read-receipt errors
    }
  };

  const markAllRead = async () => {
    const unreadIds = notifs.filter((n) => !n.read).map((n) => n.id);
    if (unreadIds.length === 0) return;
    setNotifs((prev) => prev.map((n) => ({ ...n, read: true })));
    try {
      await supabase.from('notifications').update({ read: true }).in('id', unreadIds);
    } catch {
      // Ignore transient read-receipt errors
    }
  };

  const unreadCount = notifs.filter((n) => !n.read).length;

  return (
    <div ref={wrapperRef} className="relative">
      <button
        type="button"
        onClick={() => {
          setOpen((p) => !p);
          if (!open) loadNotifications();
        }}
        aria-expanded={open}
        aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ''}`}
        className="relative w-9 h-9 flex items-center justify-center rounded-lg border border-[#DDE2E7] bg-white hover:bg-[#EEF1F4] text-[#141619] transition-colors"
      >
        <IconBell />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 bg-[#111827] text-white text-[9px] font-bold rounded-full flex items-center justify-center">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-11 w-80 sm:w-96 bg-white rounded-xl shadow-2xl border border-[#DDE2E7] z-50 overflow-hidden">
          <div className="px-4 py-3 border-b border-[#EEF1F4] flex items-center justify-between">
            <h2 className="font-display text-[14px] font-bold text-[#141619]">Notifications</h2>
            <div className="flex items-center gap-2">
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={markAllRead}
                  className="text-[11.5px] font-semibold text-[#141619] hover:text-[#DC2626] underline"
                >
                  Mark all read
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close notifications"
                className="text-[#596470] hover:text-[#141619] p-1"
              >
                <IconX />
              </button>
            </div>
          </div>

          <div className="max-h-80 overflow-y-auto">
            {loading && notifs.length === 0 ? (
              <div className="flex justify-center py-8 text-[#596470]">
                <IconLoader />
              </div>
            ) : notifs.length === 0 ? (
              <p className="text-[13px] text-[#596470] text-center py-8">
                No notifications yet.
              </p>
            ) : (
              notifs.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => {
                    if (!n.read) markRead(n.id);
                    setOpen(false);
                    if (n.type === 'claim' || n.type === 'transfer') {
                      const msg = n.message || '';
                      const isClaimerNotif = /your 6-digit|your 7-day|pickup reservation/i.test(msg);
                      const isOwnerNotif = /claimed your item|your listing is available|transfer of .* was verified/i.test(msg);
                      if (isClaimerNotif) onNavigate?.('claimed');
                      else if (isOwnerNotif) onNavigate?.('mylistings');
                      else onNavigate?.(isDonor ? 'mylistings' : 'claimed');
                    }
                  }}
                  className={`w-full text-left px-4 py-3 border-b border-[#EEF1F4] hover:bg-[#F8F9FA] transition-colors flex items-start gap-3 ${
                    !n.read ? 'bg-[#F8F9FA]' : ''
                  }`}
                >
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                      n.type === 'transfer'
                        ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                        : 'bg-[#EEF1F4] text-[#141619]'
                    }`}
                  >
                    {n.type === 'transfer' ? <IconCheck /> : <IconBox />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[12.5px] text-[#374151] leading-relaxed">{n.message}</p>
                    <p className="text-[10.5px] text-[#596470] mt-1">{timeAgo(n.created_at)}</p>
                  </div>
                  {!n.read && <span className="w-2 h-2 bg-[#111827] rounded-full shrink-0 mt-1.5" />}
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
