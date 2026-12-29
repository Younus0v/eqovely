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
  const colors = ['bg-blue-600', 'bg-violet-600', 'bg-green-600', 'bg-amber-600', 'bg-rose-600', 'bg-teal-600'];
  const bg = colors[(name || 'U').charCodeAt(0) % colors.length];

  if (safeUrl) {
    return (
      <img
        src={safeUrl}
        alt={name || 'User'}
        className={`${size} rounded-full object-cover border border-slate-200 shrink-0`}
      />
    );
  }
  return (
    <div className={`${size} rounded-full ${bg} text-white font-bold text-[12px] flex items-center justify-center shrink-0`}>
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
      }

      const profilesMap = await fetchProfilesByIds([...otherIds]);
      const listingMap = new Map(allListings.map((l) => [String(l.id), l]));

      let unreadThreads = 0;
      const list = [...grouped.values()].map((g) => {
        const last = g.messages[0];
        const profile = profilesMap.get(g.otherId);
        const listing = listingMap.get(String(g.listing_id));
        const hasUnread = g.messages.some(
          (m) =>
            m.receiver_id === user.id &&
            !(Array.isArray(m.read_by) && m.read_by.includes(user.id))
        );
        if (hasUnread) unreadThreads += 1;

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
      onUnreadCountChange?.(unreadThreads);
    } finally {
      setLoadingThreads(false);
    }
  }, [user?.id, allListings, onUnreadCountChange]);

  useEffect(() => {
    loadThreads();
  }, [loadThreads]);

  // Auto-open thread when clicked from a listing card/modal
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

  // Load messages for active thread + subscribe via Supabase Realtime Postgres Changes
  useEffect(() => {
    if (!activeThread || !user?.id) return;
    let active = true;
    setLoadingMsgs(true);

    const loadActive = async () => {
      const { data } = await supabase
        .from('messages')
        .select('*')
        .eq('listing_id', activeThread.listing_id)
        .or(
          `and(sender_id.eq.${user.id},receiver_id.eq.${activeThread.otherId}),and(sender_id.eq.${activeThread.otherId},receiver_id.eq.${user.id})`
        )
        .order('created_at', { ascending: true })
        .limit(200);

      if (!active) return;
      const list = data || [];
      setMessages(list);
      setLoadingMsgs(false);
      await markMessagesAsRead(list, user.id);
      setThreads((prev) =>
        prev.map((t) => (t.key === activeThread.key ? { ...t, hasUnread: false } : t))
      );
    };

    loadActive();

    const channel = supabase
      .channel(`chat-${activeThread.listing_id}-${user.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `listing_id=eq.${activeThread.listing_id}`,
        },
        (payload) => {
          const msg = payload.new;
          if (!msg) return;
          const matchesPair =
            (msg.sender_id === user.id && msg.receiver_id === activeThread.otherId) ||
            (msg.sender_id === activeThread.otherId && msg.receiver_id === user.id);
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
          filter: `listing_id=eq.${activeThread.listing_id}`,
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
  }, [activeThread, user?.id]);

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
    <div className="bg-white border border-slate-100 rounded-2xl shadow-sm overflow-hidden grid grid-cols-1 md:grid-cols-12 h-[calc(100dvh-10rem)] min-h-[480px]">
      {/* Thread list */}
      <aside
        className={`md:col-span-4 border-r border-slate-100 flex flex-col overflow-hidden ${
          activeThread ? 'hidden md:flex' : 'flex'
        }`}
      >
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-[16px] font-bold text-slate-900">Messages</h2>
          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-green-700 bg-green-50 px-2 py-0.5 rounded-full">
            <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" />
            Realtime
          </span>
        </div>

        <div className="flex-1 overflow-y-auto">
          {loadingThreads ? (
            <div className="flex justify-center py-12 text-slate-400">
              <IconLoader />
            </div>
          ) : threads.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full px-6 text-center py-12">
              <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center text-slate-400 mb-3">
                <IconMsg className="w-6 h-6" />
              </div>
              <p className="text-[14px] font-semibold text-slate-700">No conversations yet</p>
              <p className="text-[12px] text-slate-400 mt-1">
                Open any listing and tap Message Donor to start coordinating pickup.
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
                  className={`w-full flex items-center gap-3 px-4 py-3.5 text-left border-b border-slate-50 transition-colors ${
                    selected ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                  }`}
                >
                  <Avatar name={t.otherName} url={t.otherAvatar} size="w-10 h-10" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className={`text-[13.5px] truncate ${t.hasUnread ? 'font-bold text-slate-900' : 'font-semibold text-slate-700'}`}>
                        {t.otherName}
                      </p>
                      <span className="text-[10px] text-slate-400 shrink-0">
                        {timeAgo(t.last?.created_at)}
                      </span>
                    </div>
                    <p className={`text-[12px] truncate ${t.hasUnread ? 'font-semibold text-slate-800' : 'text-slate-400'}`}>
                      {t.last?.sender_id === user.id ? 'You: ' : ''}
                      {t.last?.message_text}
                    </p>
                    <p className="text-[10px] text-slate-400 truncate mt-0.5">{t.listingTitle}</p>
                  </div>
                  {t.hasUnread && <span className="w-2.5 h-2.5 bg-blue-600 rounded-full shrink-0" />}
                </button>
              );
            })
          )}
        </div>
      </aside>

      {/* Active conversation */}
      <section
        className={`md:col-span-8 flex flex-col overflow-hidden bg-slate-50 ${
          activeThread ? 'flex' : 'hidden md:flex'
        }`}
      >
        {!activeThread ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center px-6">
            <div className="w-14 h-14 bg-white border border-slate-100 rounded-2xl flex items-center justify-center text-slate-400 mb-3 shadow-sm">
              <IconMsg className="w-6 h-6" />
            </div>
            <p className="text-[15px] font-semibold text-slate-700">Select a conversation</p>
            <p className="text-[12px] text-slate-400 mt-1">
              Messages sync in real time with read receipts.
            </p>
          </div>
        ) : (
          <>
            <div className="bg-white border-b border-slate-100 px-4 py-3 flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setActiveThread(null)}
                aria-label="Back to conversations"
                className="md:hidden px-2 py-1 text-slate-600 hover:bg-slate-100 rounded-lg text-[13px] font-semibold"
              >
                ← Back
              </button>
              <Avatar name={activeThread.otherName} url={activeThread.otherAvatar} />
              <div className="min-w-0 flex-1">
                <p className="text-[14px] font-bold text-slate-900 truncate">{activeThread.otherName}</p>
                <p className="text-[11px] text-slate-400 truncate">{activeThread.listingTitle}</p>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-2.5">
              {loadingMsgs ? (
                <div className="flex justify-center py-10 text-slate-400">
                  <IconLoader />
                </div>
              ) : messages.length === 0 ? (
                <p className="text-[13px] text-slate-400 text-center py-12">
                  No messages yet. Say hello to coordinate pickup!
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
                        className={`max-w-[78%] px-4 py-2.5 rounded-2xl text-[13.5px] leading-relaxed ${
                          isMe
                            ? 'bg-blue-600 text-white rounded-br-sm'
                            : 'bg-white border border-slate-200 text-slate-800 rounded-bl-sm shadow-xs'
                        }`}
                      >
                        <p className="break-words whitespace-pre-wrap">{msg.message_text}</p>
                        <div className={`flex items-center gap-1 mt-1 text-[10px] ${isMe ? 'justify-end text-blue-200' : 'text-slate-400'}`}>
                          <span>
                            {new Date(msg.created_at).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                          {isMe && (
                            <span title={seenByOther ? 'Seen' : 'Sent'}>
                              {seenByOther ? '✓✓' : '✓'}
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

            <form onSubmit={handleSend} className="bg-white border-t border-slate-100 p-3 flex items-end gap-2 shrink-0">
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
                className="flex-1 text-[14px] bg-slate-50 border border-slate-200 rounded-2xl px-4 py-2.5 resize-none focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-800 max-h-32"
              />
              <button
                type="submit"
                disabled={!input.trim() || sending}
                aria-label="Send message"
                className="w-10 h-10 flex items-center justify-center bg-blue-600 hover:bg-blue-700 disabled:bg-slate-200 text-white rounded-2xl transition-all shrink-0"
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
