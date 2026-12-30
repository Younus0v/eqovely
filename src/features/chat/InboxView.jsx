import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '../../lib/supabase';
import {
  fetchProfilesByIds,
  markMessagesAsRead,
  sendChatMessage,
} from '../../lib/api';
import { IconLoader, IconMsg, IconSend } from '../../components/Icons';
import { timeAgo } from '../../lib/format';
import { toSafeImageUrl } from '../../lib/security';
import { useToast } from '../../contexts/ToastContext';

function Avatar({ name, url, size = 'w-9 h-9' }) {
  const safeUrl = toSafeImageUrl(url);
  const initials = (name || 'U').slice(0, 2).toUpperCase();

  if (safeUrl) {
    return (
      <img
        src={safeUrl}
        alt={name || 'User'}
        className={`${size} rounded-lg object-cover border border-[#DDE2E7] shrink-0`}
      />
    );
  }
  return (
    <div className={`${size} rounded-lg bg-[#0B4F3F] text-white font-display font-bold text-[12px] flex items-center justify-center shrink-0`}>
      {initials}
    </div>
  );
}

export default function InboxView({
  user,
  allListings = [],
  autoOpenListing,
  onAutoOpenHandled,
  onUnreadCountChange,
}) {
  const [threads, setThreads] = useState([]);
  const [loadingThreads, setLoadingThreads] = useState(true);
  const [activeThread, setActiveThread] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef(null);
  const showToast = useToast();

  // Keep sidebar unread count synchronized whenever threads update (including after reading)
  useEffect(() => {
    const unreadCount = threads.filter((t) => t.hasUnread).length;
    onUnreadCountChange?.(unreadCount);
  }, [threads, onUnreadCountChange]);

  const loadThreads = useCallback(async () => {
    if (!user?.id) return;
    setLoadingThreads(true);
    try {
      const { data: rows } = await supabase
        .from('messages')
        .select('*')
        .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`)
        .order('created_at', { ascending: false })
        .limit(300);

      const msgs = rows || [];
      const grouped = new Map();
      const otherIds = new Set();
      const listingIds = new Set();

      for (const m of msgs) {
        const otherId = m.sender_id === user.id ? m.receiver_id : m.sender_id;
        if (!otherId) continue;
        const threadKey = `${m.listing_id}::${otherId}`;
        if (!grouped.has(threadKey)) {
          grouped.set(threadKey, {
            key: threadKey,
            listing_id: m.listing_id,
            otherId,
            messages: [],
          });
        }
        grouped.get(threadKey).messages.push(m);
        otherIds.add(otherId);
        if (m.listing_id) listingIds.add(String(m.listing_id));
      }

      const listingMap = new Map(allListings.map((l) => [String(l.id), l]));
      const missingListingIds = [...listingIds].filter((id) => !listingMap.has(id));

      const [profilesMap, fetchedListingsRes] = await Promise.all([
        fetchProfilesByIds([...otherIds]),
        missingListingIds.length > 0
          ? supabase.from('listings').select('id,title').in('id', missingListingIds)
          : Promise.resolve({ data: [] }),
      ]);

      for (const item of fetchedListingsRes.data || []) {
        listingMap.set(String(item.id), item);
      }

      const list = [...grouped.values()].map((g) => {
        const last = g.messages[0];
        const profile = profilesMap.get(g.otherId);
        const listing = listingMap.get(String(g.listing_id));
        const hasUnread = g.messages.some(
          (m) =>
            m.receiver_id === user.id &&
            !(Array.isArray(m.read_by) && m.read_by.includes(user.id))
        );

        return {
          key: g.key,
          listing_id: g.listing_id,
          listingTitle: listing?.title || 'Listing Conversation',
          otherId: g.otherId,
          otherName:
            profile?.org_name ||
            profile?.username ||
            g.messages.find((m) => m.sender_id === g.otherId)?.sender_name ||
            'Member',
          otherAvatar: profile?.avatar_url || '',
          last,
          hasUnread,
        };
      });

      setThreads(list);
    } finally {
      setLoadingThreads(false);
    }
  }, [user?.id, allListings]);

  useEffect(() => {
    loadThreads();
  }, [loadThreads]);

  useEffect(() => {
    if (!autoOpenListing || !user?.id) return;
    const otherId =
      autoOpenListing.owner_id === user.id
        ? autoOpenListing.claimer_id
        : autoOpenListing.owner_id;
    if (!otherId) {
      onAutoOpenHandled?.();
      return;
    }
    setActiveThread({
      key: `${autoOpenListing.id}::${otherId}`,
      listing_id: autoOpenListing.id,
      listingTitle: autoOpenListing.title,
      otherId,
      otherName:
        autoOpenListing.owner_id === user.id
          ? 'Recipient'
          : autoOpenListing.owner_org_name || autoOpenListing.owner_username || 'Donor',
      otherAvatar: '',
    });
    if (autoOpenListing.owner_id !== user.id) {
      setInput(`Hi! I'm interested in "${autoOpenListing.title}". Can we coordinate pickup?`);
    }
    onAutoOpenHandled?.();
  }, [autoOpenListing, user?.id, onAutoOpenHandled]);

  const activeKey = activeThread?.key || null;
  const activeListingId = activeThread?.listing_id || null;
  const activeOtherId = activeThread?.otherId || null;

  // Load messages + subscribe via Supabase Realtime keyed on primitive thread identifiers
  useEffect(() => {
    if (!activeKey || !activeListingId || !activeOtherId || !user?.id) return;
    let active = true;
    setLoadingMsgs(true);

    const loadActive = async () => {
      const { data } = await supabase
        .from('messages')
        .select('*')
        .eq('listing_id', activeListingId)
        .or(
          `and(sender_id.eq.${user.id},receiver_id.eq.${activeOtherId}),and(sender_id.eq.${activeOtherId},receiver_id.eq.${user.id})`
        )
        .order('created_at', { ascending: true })
        .limit(200);

      if (!active) return;
      const list = data || [];
      setMessages(list);
      setLoadingMsgs(false);
      await markMessagesAsRead(list, user.id);
      if (active) {
        setThreads((prev) =>
          prev.map((t) => (t.key === activeKey ? { ...t, hasUnread: false } : t))
        );
      }
    };

    loadActive();

    const channel = supabase
      .channel(`chat-${activeListingId}-${user.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `listing_id=eq.${activeListingId}`,
        },
        (payload) => {
          const msg = payload.new;
          if (!msg) return;
          const matchesPair =
            (msg.sender_id === user.id && msg.receiver_id === activeOtherId) ||
            (msg.sender_id === activeOtherId && msg.receiver_id === user.id);
          if (!matchesPair) return;

          setMessages((prev) => {
            if (prev.some((m) => m.id === msg.id)) return prev;
            return [...prev, msg];
          });
          if (msg.receiver_id === user.id) {
            markMessagesAsRead([msg], user.id);
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'messages',
          filter: `listing_id=eq.${activeListingId}`,
        },
        (payload) => {
          const updated = payload.new;
          if (!updated) return;
          setMessages((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
        }
      )
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [activeKey, activeListingId, activeOtherId, user?.id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleSend = async (e) => {
    e?.preventDefault();
    const text = input.trim();
    if (!text || !activeThread || sending) return;
    setSending(true);
    setInput('');
    try {
      const saved = await sendChatMessage({
        listingId: activeThread.listing_id,
        sender: user,
        receiverId: activeThread.otherId,
        text,
      });
      setMessages((prev) => (prev.some((m) => m.id === saved.id) ? prev : [...prev, saved]));
      loadThreads();
    } catch (err) {
      setInput(text);
      showToast(err.message || 'Message failed to send.', 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="bg-white border border-[#DDE2E7] rounded-xl overflow-hidden grid grid-cols-1 md:grid-cols-12 h-[calc(100dvh-10rem)] min-h-[480px]">
      {/* Thread list */}
      <aside
        className={`md:col-span-4 border-r border-[#DDE2E7] flex flex-col overflow-hidden ${
          activeThread ? 'hidden md:flex' : 'flex'
        }`}
      >
        <div className="px-4 py-3.5 border-b border-[#DDE2E7] flex items-center justify-between">
          <h2 className="font-display text-[16px] font-bold text-[#141619]">Messages</h2>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#15803D]">
            <span className="w-2 h-2 bg-[#15803D] rounded-full" aria-hidden="true" />
            Live
          </span>
        </div>

        <div className="flex-1 overflow-y-auto">
          {loadingThreads ? (
            <div className="flex justify-center py-12 text-[#596470]">
              <IconLoader />
            </div>
          ) : threads.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full px-6 text-center py-12">
              <div className="w-11 h-11 bg-[#EEF1F4] rounded-xl flex items-center justify-center text-[#596470] mb-3">
                <IconMsg className="w-5 h-5" />
              </div>
              <p className="text-[14px] font-semibold text-[#141619]">No conversations yet</p>
              <p className="text-[12.5px] text-[#596470] mt-1">
                Open any listing and select Message Donor to coordinate pickup.
              </p>
            </div>
          ) : (
            threads.map((t) => {
              const selected = activeThread?.key === t.key;
              return (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setActiveThread(t)}
                  className={`w-full flex items-center gap-3 px-4 py-3.5 text-left border-b border-[#EEF1F4] transition-colors ${
                    selected ? 'bg-[#EEF1F4]' : 'hover:bg-[#F8F9FA]'
                  }`}
                >
                  <Avatar name={t.otherName} url={t.otherAvatar} size="w-9 h-9" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className={`text-[13.5px] truncate ${t.hasUnread ? 'font-bold text-[#141619]' : 'font-semibold text-[#374151]'}`}>
                        {t.otherName}
                      </p>
                      <span className="text-[10.5px] text-[#596470] shrink-0">
                        {timeAgo(t.last?.created_at)}
                      </span>
                    </div>
                    <p className={`text-[12px] truncate ${t.hasUnread ? 'font-semibold text-[#141619]' : 'text-[#596470]'}`}>
                      {t.last?.sender_id === user.id ? 'You: ' : ''}
                      {t.last?.message_text}
                    </p>
                    <p className="text-[10.5px] text-[#596470] truncate mt-0.5">{t.listingTitle}</p>
                  </div>
                  {t.hasUnread && <span className="w-2.5 h-2.5 bg-[#F59E0B] rounded-full shrink-0" />}
                </button>
              );
            })
          )}
        </div>
      </aside>

      {/* Active conversation */}
      <section
        className={`md:col-span-8 flex flex-col overflow-hidden bg-[#F8F9FA] ${
          activeThread ? 'flex' : 'hidden md:flex'
        }`}
      >
        {!activeThread ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center px-6">
            <div className="w-12 h-12 bg-white border border-[#DDE2E7] rounded-xl flex items-center justify-center text-[#596470] mb-3">
              <IconMsg className="w-5 h-5" />
            </div>
            <p className="text-[15px] font-semibold text-[#141619]">Select a conversation</p>
            <p className="text-[12.5px] text-[#596470] mt-1">
              Messages sync in real time with read receipts.
            </p>
          </div>
        ) : (
          <>
            <div className="bg-white border-b border-[#DDE2E7] px-4 py-3 flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setActiveThread(null)}
                aria-label="Back to conversations"
                className="md:hidden px-2.5 py-1 text-[#141619] hover:bg-[#EEF1F4] rounded-lg text-[13px] font-semibold"
              >
                Back
              </button>
              <Avatar name={activeThread.otherName} url={activeThread.otherAvatar} />
              <div className="min-w-0 flex-1">
                <p className="text-[14px] font-bold text-[#141619] truncate">{activeThread.otherName}</p>
                <p className="text-[11.5px] text-[#596470] truncate">{activeThread.listingTitle}</p>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-2.5">
              {loadingMsgs ? (
                <div className="flex justify-center py-10 text-[#596470]">
                  <IconLoader />
                </div>
              ) : messages.length === 0 ? (
                <p className="text-[13px] text-[#596470] text-center py-12">
                  No messages yet. Say hello to coordinate pickup.
                </p>
              ) : (
                messages.map((msg) => {
                  const isMe = msg.sender_id === user.id;
                  const seenByOther =
                    Array.isArray(msg.read_by) &&
                    msg.read_by.some((id) => id !== user.id);

                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                    >
                      <div
                        className={`max-w-[78%] px-3.5 py-2.5 rounded-xl text-[13.5px] leading-relaxed ${
                          isMe
                            ? 'bg-[#0B4F3F] text-white rounded-br-sm'
                            : 'bg-white border border-[#DCE3DF] text-[#10201B] rounded-bl-sm'
                        }`}
                      >
                        <p className="break-words whitespace-pre-wrap">{msg.message_text}</p>
                        <div className={`flex items-center gap-1 mt-1 text-[10px] ${isMe ? 'justify-end text-zinc-400' : 'text-[#596470]'}`}>
                          <span>
                            {new Date(msg.created_at).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                          {isMe && (
                            <span title={seenByOther ? 'Seen' : 'Sent'}>
                              {seenByOther ? 'Seen' : 'Sent'}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={bottomRef} />
            </div>

            <form onSubmit={handleSend} className="bg-white border-t border-[#DDE2E7] p-3 flex items-end gap-2 shrink-0">
              <label htmlFor="chat-input" className="sr-only">
                Type a message
              </label>
              <textarea
                id="chat-input"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    handleSend();
                  }
                }}
                rows={1}
                maxLength={2000}
                placeholder="Write a message… (Enter to send)"
                className="flex-1 text-[14px] bg-[#F8F9FA] border border-[#DDE2E7] focus:border-[#141619] rounded-lg px-3.5 py-2.5 resize-none focus:outline-none text-[#141619] max-h-32"
              />
              <button
                type="submit"
                disabled={!input.trim() || sending}
                aria-label="Send message"
                className="w-10 h-10 flex items-center justify-center bg-[#0B4F3F] hover:bg-[#083A2E] disabled:bg-[#DCE3DF] disabled:text-[#8FA59D] text-white rounded-lg transition-colors shrink-0"
              >
                {sending ? <IconLoader /> : <IconSend />}
              </button>
            </form>
          </>
        )}
      </section>
    </div>
  );
}
