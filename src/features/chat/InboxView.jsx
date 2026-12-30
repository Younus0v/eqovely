import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { supabase } from '../../lib/supabase';
import {
  fetchProfilesByIds,
  markMessagesAsRead,
  sendChatMessage,
} from '../../lib/api';
import { IconBox, IconLoader, IconMsg, IconSearch, IconSend } from '../../components/Icons';
import { parseListingImages, timeAgo } from '../../lib/format';
import { toSafeImageUrl } from '../../lib/security';
import { STATUS_BADGE, STATUS_LABEL } from '../../lib/constants';
import { useToast } from '../../contexts/ToastContext';

function Avatar({ name, url, size = 'w-9 h-9' }) {
  const safeUrl = toSafeImageUrl(url);
  const initials = (name || 'U').slice(0, 2).toUpperCase();

  if (safeUrl) {
    return (
      <img
        src={safeUrl}
        alt={name || 'User'}
        className={`${size} rounded-full object-cover border border-[#E5E7EB] shrink-0`}
      />
    );
  }
  return (
    <div className={`${size} rounded-full bg-[#111827] text-white font-semibold text-[12px] flex items-center justify-center shrink-0`}>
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
  const [threadSearch, setThreadSearch] = useState('');
  const [activeThread, setActiveThread] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);

  const bottomRef = useRef(null);
  const allListingsRef = useRef(allListings);
  const threadsRef = useRef(threads);
  const hasLoadedThreadsRef = useRef(false);
  const activeKeyRef = useRef(null);
  const showToast = useToast();

  allListingsRef.current = allListings;
  threadsRef.current = threads;
  activeKeyRef.current = activeThread?.key || null;

  useEffect(() => {
    const unreadCount = threads.filter((t) => t.hasUnread).length;
    onUnreadCountChange?.(unreadCount);
  }, [threads, onUnreadCountChange]);

  const loadThreads = useCallback(
    async ({ silent = false } = {}) => {
      if (!user?.id) return;
      if (!silent && !hasLoadedThreadsRef.current) {
        setLoadingThreads(true);
      }
      try {
        const { data: rows, error } = await supabase
          .from('messages')
          .select('*')
          .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`)
          .order('created_at', { ascending: false })
          .limit(300);

        if (error) throw error;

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

        const listingMap = new Map(allListingsRef.current.map((l) => [String(l.id), l]));
        const missingListingIds = [...listingIds].filter((id) => !listingMap.has(id));

        const [profilesMap, fetchedListingsRes] = await Promise.all([
          fetchProfilesByIds([...otherIds]),
          missingListingIds.length > 0
            ? supabase.from('listings').select('id,title,status,images,image_url').in('id', missingListingIds)
            : Promise.resolve({ data: [] }),
        ]);

        for (const item of fetchedListingsRes.data || []) {
          listingMap.set(String(item.id), item);
        }

        const list = [...grouped.values()].map((g) => {
          const last = g.messages[0];
          const profile = profilesMap.get(g.otherId);
          const listing = listingMap.get(String(g.listing_id));
          const hasUnread =
            activeKeyRef.current !== g.key &&
            g.messages.some(
              (m) =>
                m.receiver_id === user.id &&
                !(Array.isArray(m.read_by) && m.read_by.includes(user.id))
            );

          return {
            key: g.key,
            listing_id: g.listing_id,
            listingTitle: listing?.title || 'Listing Conversation',
            listingStatus: listing?.status || null,
            listingImage: listing ? parseListingImages(listing)[0] || null : null,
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
        hasLoadedThreadsRef.current = true;
      } catch (err) {
        if (!silent) {
          showToast(err.message || 'Could not load messages.', 'error');
        }
      } finally {
        setLoadingThreads(false);
      }
    },
    [user?.id, showToast]
  );

  // Initial load only — never resets when marketplace refreshes
  useEffect(() => {
    hasLoadedThreadsRef.current = false;
    loadThreads();
  }, [loadThreads]);

  // Live incoming sidebar updates with zero spinner flash
  useEffect(() => {
    if (!user?.id) return;
    const inboxChannel = supabase
      .channel(`inbox-sidebar-${user.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `receiver_id=eq.${user.id}`,
        },
        (payload) => {
          const msg = payload.new;
          if (!msg || !msg.sender_id) return;
          const key = `${msg.listing_id}::${msg.sender_id}`;
          const existsInSidebar = threadsRef.current.some((t) => t.key === key);

          if (!existsInSidebar) {
            loadThreads({ silent: true });
            return;
          }

          setThreads((prev) => {
            const idx = prev.findIndex((t) => t.key === key);
            if (idx === -1) return prev;
            const updated = {
              ...prev[idx],
              last: msg,
              hasUnread: activeKeyRef.current !== key,
            };
            const rest = prev.filter((_, i) => i !== idx);
            return [updated, ...rest];
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(inboxChannel);
    };
  }, [user?.id, loadThreads]);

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

    const threadKey = `${autoOpenListing.id}::${otherId}`;
    const existing = threadsRef.current.find((t) => t.key === threadKey);

    if (existing) {
      setActiveThread(existing);
    } else {
      const initialName =
        autoOpenListing.owner_id === user.id
          ? autoOpenListing.claimer_name || 'Recipient'
          : autoOpenListing.owner_org_name || autoOpenListing.owner_username || 'Donor';

      setActiveThread({
        key: threadKey,
        listing_id: autoOpenListing.id,
        listingTitle: autoOpenListing.title,
        listingStatus: autoOpenListing.status || null,
        listingImage: parseListingImages(autoOpenListing)[0] || null,
        otherId,
        otherName: initialName,
        otherAvatar: '',
      });

      if (autoOpenListing.owner_id !== user.id) {
        setInput(`Hi! I'm interested in "${autoOpenListing.title}". Can we coordinate pickup?`);
      }

      fetchProfilesByIds([otherId])
        .then((profilesMap) => {
          const profile = profilesMap.get(otherId);
          if (!profile) return;
          const resolvedName = profile.org_name || profile.username || initialName;
          setActiveThread((prev) =>
            prev && prev.key === threadKey
              ? { ...prev, otherName: resolvedName, otherAvatar: profile.avatar_url || prev.otherAvatar }
              : prev
          );
        })
        .catch(() => {});
    }

    onAutoOpenHandled?.();
  }, [autoOpenListing, user?.id, onAutoOpenHandled]);

  const activeKey = activeThread?.key || null;
  const activeListingId = activeThread?.listing_id || null;
  const activeOtherId = activeThread?.otherId || null;

  useEffect(() => {
    if (!activeKey || !activeListingId || !activeOtherId || !user?.id) return;
    let active = true;
    setLoadingMsgs(true);

    const loadActive = async () => {
      try {
        const { data, error } = await supabase
          .from('messages')
          .select('*')
          .eq('listing_id', activeListingId)
          .or(
            `and(sender_id.eq.${user.id},receiver_id.eq.${activeOtherId}),and(sender_id.eq.${activeOtherId},receiver_id.eq.${user.id})`
          )
          .order('created_at', { ascending: true })
          .limit(200);

        if (error) throw error;
        if (!active) return;
        const list = data || [];
        setMessages(list);
        await markMessagesAsRead(list, user.id);
        if (active) {
          setThreads((prev) =>
            prev.map((t) => (t.key === activeKey ? { ...t, hasUnread: false } : t))
          );
        }
      } catch (err) {
        if (active) showToast(err.message || 'Could not load conversation.', 'error');
      } finally {
        if (active) setLoadingMsgs(false);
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
          const matchesPair =
            (updated.sender_id === user.id && updated.receiver_id === activeOtherId) ||
            (updated.sender_id === activeOtherId && updated.receiver_id === user.id);
          if (!matchesPair) return;
          setMessages((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
        }
      )
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [activeKey, activeListingId, activeOtherId, user?.id, showToast]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const filteredThreads = useMemo(() => {
    const q = threadSearch.trim().toLowerCase();
    if (!q) return threads;
    return threads.filter(
      (t) =>
        (t.otherName || '').toLowerCase().includes(q) ||
        (t.listingTitle || '').toLowerCase().includes(q) ||
        (t.last?.message_text || '').toLowerCase().includes(q)
    );
  }, [threads, threadSearch]);

  const upsertThreadInPlace = useCallback((threadMeta, msg) => {
    setThreads((prev) => {
      const idx = prev.findIndex((t) => t.key === threadMeta.key);
      const nextThread =
        idx >= 0
          ? { ...prev[idx], last: msg, hasUnread: false }
          : {
              ...threadMeta,
              last: msg,
              hasUnread: false,
            };
      const rest = idx >= 0 ? prev.filter((_, i) => i !== idx) : prev;
      return [nextThread, ...rest];
    });
  }, []);

  const handleSend = async (e) => {
    e?.preventDefault();
    const text = input.trim();
    if (!text || !activeThread || sending) return;

    const currentThread = activeThread;
    const tempId = `opt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const optimisticMsg = {
      id: tempId,
      listing_id: currentThread.listing_id,
      sender_id: user.id,
      sender_name: user.username || user.org_name || 'Member',
      sender_avatar_url: user.avatar_url || '',
      receiver_id: currentThread.otherId,
      message_text: text,
      read_by: [user.id],
      created_at: new Date().toISOString(),
      _optimistic: true,
    };

    const previousThreads = threadsRef.current;
    setSending(true);
    setInput('');
    // 0ms optimistic message + smooth in-place sidebar update (zero reload or spinner flash)
    setMessages((prev) => [...prev, optimisticMsg]);
    upsertThreadInPlace(currentThread, optimisticMsg);

    try {
      const saved = await sendChatMessage({
        listingId: currentThread.listing_id,
        sender: user,
        receiverId: currentThread.otherId,
        text,
      });
      setMessages((prev) => {
        const withoutTemp = prev.filter((m) => m.id !== tempId);
        if (withoutTemp.some((m) => m.id === saved.id)) return withoutTemp;
        return [...withoutTemp, saved];
      });
      upsertThreadInPlace(currentThread, saved);
    } catch (err) {
      setMessages((prev) => prev.filter((m) => m.id !== tempId));
      setThreads(previousThreads);
      setInput(text);
      showToast(err.message || 'Message failed to send.', 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="w-full h-full bg-white grid grid-cols-1 md:grid-cols-12 overflow-hidden">
      {/* Full-height thread sidebar */}
      <aside
        className={`md:col-span-4 lg:col-span-3 border-r border-[#E5E7EB] flex flex-col min-h-0 bg-white ${
          activeThread ? 'hidden md:flex' : 'flex'
        }`}
      >
        <div className="px-4 py-3 border-b border-[#E5E7EB] space-y-2.5 shrink-0">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-[15px] font-bold text-[#111827]">Conversations</h2>
          </div>
          <div className="relative">
            <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#9CA3AF]">
              <IconSearch className="w-3.5 h-3.5" />
            </span>
            <input
              type="search"
              value={threadSearch}
              onChange={(e) => setThreadSearch(e.target.value)}
              placeholder="Search messages…"
              aria-label="Search conversations"
              className="w-full h-8 pl-8 pr-3 bg-[#F3F4F6] focus:bg-white border border-transparent focus:border-[#111827] rounded-lg text-[12.5px] text-[#111827] placeholder-[#6B7280] focus:outline-none"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto min-h-0">
          {loadingThreads ? (
            <div className="flex justify-center py-12 text-[#6B7280]">
              <IconLoader />
            </div>
          ) : filteredThreads.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full px-6 text-center py-12">
              <div className="w-11 h-11 bg-[#F3F4F6] rounded-xl flex items-center justify-center text-[#6B7280] mb-3">
                <IconMsg className="w-5 h-5" />
              </div>
              <p className="text-[13.5px] font-semibold text-[#111827]">
                {threadSearch ? 'No matching chats' : 'No conversations yet'}
              </p>
              <p className="text-[12px] text-[#6B7280] mt-1">
                Open any listing and click Message Donor to coordinate pickup.
              </p>
            </div>
          ) : (
            filteredThreads.map((t) => {
              const selected = activeThread?.key === t.key;
              return (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setActiveThread(t)}
                  className={`w-full flex items-center gap-3 px-4 py-3 text-left border-b border-[#F3F4F6] transition-colors ${
                    selected ? 'bg-[#F3F4F6]' : 'hover:bg-[#F9FAFB]'
                  }`}
                >
                  <Avatar name={t.otherName} url={t.otherAvatar} size="w-9 h-9" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className={`text-[13px] truncate ${t.hasUnread || selected ? 'font-bold text-[#111827]' : 'font-semibold text-[#374151]'}`}>
                        {t.otherName}
                      </p>
                      <span className="text-[10.5px] text-[#9CA3AF] shrink-0">
                        {timeAgo(t.last?.created_at)}
                      </span>
                    </div>
                    <p className={`text-[12px] truncate ${t.hasUnread ? 'font-semibold text-[#111827]' : 'text-[#6B7280]'}`}>
                      {t.last?.sender_id === user.id ? 'You: ' : ''}
                      {t.last?.message_text}
                    </p>
                    <p className="text-[10.5px] text-[#4B5563] font-medium truncate mt-0.5">{t.listingTitle}</p>
                  </div>
                  {t.hasUnread && <span className="w-2.5 h-2.5 bg-[#111827] rounded-full shrink-0" />}
                </button>
              );
            })
          )}
        </div>
      </aside>

      {/* Full-height active chat pane */}
      <section
        className={`md:col-span-8 lg:col-span-9 flex flex-col min-h-0 bg-[#F7F8F9] ${
          activeThread ? 'flex' : 'hidden md:flex'
        }`}
      >
        {!activeThread ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center px-6">
            <div className="w-12 h-12 bg-white border border-[#E5E7EB] rounded-2xl flex items-center justify-center text-[#6B7280] mb-3 shadow-xs">
              <IconMsg className="w-5 h-5" />
            </div>
            <p className="text-[15px] font-semibold text-[#111827]">Select a conversation</p>
            <p className="text-[12.5px] text-[#6B7280] mt-1 max-w-xs">
              Your messages sync in real time with read receipts so you can coordinate smooth local handoffs.
            </p>
          </div>
        ) : (
          <>
            {/* Conversation header with item context */}
            <div className="bg-white border-b border-[#E5E7EB] px-4 sm:px-5 py-3 flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setActiveThread(null)}
                  aria-label="Back to conversations"
                  className="md:hidden px-2.5 py-1 text-[#111827] hover:bg-[#F3F4F6] border border-[#E5E7EB] rounded-lg text-[12.5px] font-semibold shrink-0"
                >
                  ← Back
                </button>
                <Avatar name={activeThread.otherName} url={activeThread.otherAvatar} />
                <div className="min-w-0">
                  <p className="text-[14px] font-bold text-[#111827] truncate">{activeThread.otherName}</p>
                  <div className="flex items-center gap-2 text-[11.5px] text-[#6B7280]">
                    <span className="truncate font-medium text-[#374151]">{activeThread.listingTitle}</span>
                    {activeThread.listingStatus && (
                      <span className={`text-[10px] font-semibold px-1.5 py-0.2 rounded shrink-0 ${STATUS_BADGE[activeThread.listingStatus] || 'bg-gray-100 text-gray-600'}`}>
                        {STATUS_LABEL[activeThread.listingStatus] || activeThread.listingStatus}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {activeThread.listingImage ? (
                <img
                  src={activeThread.listingImage}
                  alt={activeThread.listingTitle}
                  className="w-10 h-10 rounded-lg object-cover border border-[#E5E7EB] shrink-0 hidden sm:block"
                />
              ) : (
                <div className="w-10 h-10 rounded-lg bg-[#F3F4F6] border border-[#E5E7EB] hidden sm:flex items-center justify-center text-[#9CA3AF] shrink-0">
                  <IconBox className="w-4 h-4" />
                </div>
              )}
            </div>

            {/* Full-bleed messages scroll stream */}
            <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 space-y-2.5 min-h-0">
              {loadingMsgs ? (
                <div className="flex justify-center py-10 text-[#6B7280]">
                  <IconLoader />
                </div>
              ) : messages.length === 0 ? (
                <p className="text-[13px] text-[#6B7280] text-center py-12">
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
                        className={`max-w-[78%] sm:max-w-[65%] px-3.5 py-2.5 rounded-2xl text-[13.5px] leading-relaxed ${
                          isMe
                            ? 'bg-[#111827] text-white rounded-br-sm'
                            : 'bg-white border border-[#E5E7EB] text-[#111827] rounded-bl-sm'
                        } ${msg._optimistic ? 'opacity-80' : ''}`}
                      >
                        <p className="break-words whitespace-pre-wrap">{msg.message_text}</p>
                        <div className={`flex items-center gap-1.5 mt-1 text-[10px] ${isMe ? 'justify-end text-gray-300' : 'text-[#9CA3AF]'}`}>
                          <span>
                            {new Date(msg.created_at).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                          {isMe && (
                            <span title={msg._optimistic ? 'Sending' : seenByOther ? 'Seen' : 'Sent'}>
                              · {msg._optimistic ? 'Sending' : seenByOther ? 'Seen' : 'Sent'}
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

            {/* Sticky full-width composer */}
            <form onSubmit={handleSend} className="bg-white border-t border-[#E5E7EB] px-4 py-3 flex items-end gap-2.5 shrink-0">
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
                className="flex-1 text-[13.5px] bg-[#F3F4F6] focus:bg-white border border-[#E5E7EB] focus:border-[#111827] rounded-xl px-3.5 py-2.5 resize-none focus:outline-none text-[#111827] max-h-32"
              />
              <button
                type="submit"
                disabled={!input.trim() || sending}
                aria-label="Send message"
                className="w-10 h-10 flex items-center justify-center bg-[#111827] hover:bg-[#1F2937] disabled:bg-[#E5E7EB] disabled:text-[#9CA3AF] text-white rounded-xl transition-colors shrink-0"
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
