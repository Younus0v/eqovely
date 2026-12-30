import { supabase } from './supabase';
import { ALLOWED_IMAGE_TYPES, MAX_UPLOAD_BYTES } from './constants';
import { extractStoragePath, parseListingImages } from './format';
import { compressListingImage } from './imageCompress';

/**
 * Invokes a Supabase Edge Function and surfaces structured JSON error messages cleanly.
 */
export async function invokeFunction(name, body = {}) {
  const { data, error } = await supabase.functions.invoke(name, { body });
  if (error) {
    let message = error.message || 'Request failed';
    let details = {};
    try {
      if (error.context && typeof error.context.json === 'function') {
        const parsed = await error.context.json();
        if (parsed?.error) message = parsed.error;
        details = parsed || {};
      }
    } catch {
      // Fallback to default error message
    }
    const err = new Error(message);
    err.details = details;
    throw err;
  }
  return data;
}

// ─── Listings ─────────────────────────────────────────────────────────────────

export const PUBLIC_LISTING_COLS =
  'id,title,description,category,condition,pickup_method,quantity,location,country,region_country,image_url,images,status,owner_id,owner_username,owner_org_name,owner_type,owner_region,organization,claimer_id,flags,moderation_status,moderation_note,owner_transfers_completed,created_at,updated_at';

export const LISTINGS_PAGE_SIZE = 60;

export async function fetchListingsPage({ offset = 0, limit = LISTINGS_PAGE_SIZE } = {}) {
  const { data, error, count } = await supabase
    .from('listings')
    .select(PUBLIC_LISTING_COLS, { count: 'exact' })
    .in('status', ['available', 'pending', 'claimed'])
    .neq('moderation_status', 'removed')
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);
  if (error) throw error;
  const rows = data || [];
  const total = typeof count === 'number' ? count : offset + rows.length;
  return {
    rows,
    total,
    hasMore: offset + rows.length < total,
  };
}

export async function fetchListings(limit = 120) {
  const { rows } = await fetchListingsPage({ offset: 0, limit });
  return rows;
}

export async function fetchListingPreview(limit = 24) {
  const { data, error } = await supabase
    .from('listings')
    .select(PUBLIC_LISTING_COLS)
    .in('status', ['available', 'pending', 'claimed'])
    .neq('moderation_status', 'removed')
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data || [];
}

export async function fetchListingById(listingId) {
  const { data, error } = await supabase
    .from('listings')
    .select(PUBLIC_LISTING_COLS)
    .eq('id', listingId)
    .neq('moderation_status', 'removed')
    .maybeSingle();
  if (error) return null;
  return data;
}

export async function fetchMyListings(userId) {
  const { data, error } = await supabase
    .from('listings')
    .select(PUBLIC_LISTING_COLS)
    .eq('owner_id', userId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  const rows = data || [];
  const claimerIds = rows.map((r) => r.claimer_id).filter(Boolean);
  if (claimerIds.length === 0) return rows;
  const profilesMap = await fetchProfilesByIds(claimerIds);
  return rows.map((r) => {
    const p = r.claimer_id ? profilesMap.get(r.claimer_id) : null;
    return {
      ...r,
      claimer_name: p?.org_name || p?.username || null,
      claimer_username: p?.username || null,
    };
  });
}

export async function fetchClaimedListingsWithPins(userId) {
  const [listingsRes, claimsRes] = await Promise.all([
    supabase
      .from('listings')
      .select(PUBLIC_LISTING_COLS)
      .eq('claimer_id', userId)
      .order('created_at', { ascending: false }),
    supabase
      .from('listing_claims')
      .select('listing_id,pin_code,status,attempts,max_attempts,expires_at,created_at,verified_at')
      .eq('claimer_id', userId),
  ]);
  if (listingsRes.error) throw listingsRes.error;
  const claimMap = new Map(
    (claimsRes.data || []).map((c) => [c.listing_id, c])
  );
  return (listingsRes.data || []).map((listing) => ({
    ...listing,
    claim: claimMap.get(listing.id) || null,
  }));
}

export async function createListing(payload, contactInfo) {
  const { data, error } = await supabase
    .from('listings')
    .insert(payload)
    .select(PUBLIC_LISTING_COLS)
    .single();
  if (error) throw error;

  if (contactInfo && contactInfo.contact_email) {
    await supabase.from('listing_contacts').upsert({
      listing_id: data.id,
      owner_id: payload.owner_id,
      contact_email: contactInfo.contact_email,
    });
  }
  return data;
}

export async function updateListingDetails(listingId, fields) {
  const { data, error } = await supabase
    .from('listings')
    .update(fields)
    .eq('id', listingId)
    .select(PUBLIC_LISTING_COLS)
    .single();
  if (error) throw error;
  return data;
}

export async function deleteListingAndPhotos(listing) {
  const imgs = parseListingImages(listing);
  const paths = imgs
    .map((u) => extractStoragePath(u, 'listing-photos'))
    .filter(Boolean);

  // Delete the database record FIRST so a failed DB delete never leaves broken dead images
  const { error } = await supabase
    .from('listings')
    .delete()
    .eq('id', listing.id);
  if (error) throw error;

  if (paths.length > 0) {
    await supabase.storage.from('listing-photos').remove(paths).catch(() => {});
  }
}

export async function fetchListingContact(listingId) {
  const { data, error } = await supabase
    .from('listing_contacts')
    .select('contact_email')
    .eq('listing_id', listingId)
    .maybeSingle();
  if (error) return null;
  return data;
}

// ─── Saved / Bookmarked Listings ──────────────────────────────────────────────

export async function fetchSavedListingIds(userId) {
  const { data, error } = await supabase
    .from('saved_listings')
    .select('listing_id')
    .eq('user_id', userId);
  if (error) return new Set();
  return new Set((data || []).map((r) => r.listing_id));
}

export async function toggleSavedListing(listingId, userId, currentlySaved) {
  if (currentlySaved) {
    const { error } = await supabase
      .from('saved_listings')
      .delete()
      .eq('listing_id', listingId)
      .eq('user_id', userId);
    if (error) throw error;
    return false;
  }
  const { error } = await supabase.from('saved_listings').insert({
    listing_id: listingId,
    user_id: userId,
  });
  if (error) throw error;
  return true;
}

// ─── Server-Side 6-Digit PIN Handshake ────────────────────────────────────────

export function claimListing(listingId) {
  return invokeFunction('transfer-handshake', {
    action: 'claim',
    listing_id: listingId,
  });
}

export function verifyTransferPin(listingId, pin) {
  return invokeFunction('transfer-handshake', {
    action: 'verify',
    listing_id: listingId,
    pin,
  });
}

export function cancelPendingClaim(listingId) {
  return invokeFunction('transfer-handshake', {
    action: 'cancel_claim',
    listing_id: listingId,
  });
}

// ─── Flags ────────────────────────────────────────────────────────────────────

export async function fetchMyFlaggedIds(userId) {
  const { data, error } = await supabase
    .from('listing_flags')
    .select('listing_id')
    .eq('user_id', userId);
  if (error) return new Set();
  return new Set((data || []).map((r) => r.listing_id));
}

export async function toggleListingFlag(listingId, userId, currentlyFlagged, reason = '') {
  if (currentlyFlagged) {
    const { error } = await supabase
      .from('listing_flags')
      .delete()
      .eq('listing_id', listingId)
      .eq('user_id', userId);
    if (error) throw error;
    return false;
  }
  const { error } = await supabase.from('listing_flags').insert({
    listing_id: listingId,
    user_id: userId,
    reason: reason || null,
  });
  if (error) throw error;
  return true;
}

// ─── Storage Uploads (User-folder scoped) ─────────────────────────────────────

const MAX_RAW_UPLOAD_BYTES = 12 * 1024 * 1024;

export async function uploadListingPhoto(userId, file) {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new Error('Only JPG, PNG, WEBP, and GIF images are allowed.');
  }
  if (file.size > MAX_RAW_UPLOAD_BYTES) {
    throw new Error('Each photo must be under 12 MB.');
  }

  const optimized = await compressListingImage(file, { maxDimension: 1280, quality: 0.82 });
  if (optimized.size > MAX_UPLOAD_BYTES) {
    throw new Error('Compressed photo is still over 5 MB. Please choose a smaller image.');
  }

  const ext = (optimized.name.split('.').pop() || 'webp').toLowerCase().replace(/[^a-z0-9]/g, '');
  const path = `${userId}/${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
  const { error } = await supabase.storage
    .from('listing-photos')
    .upload(path, optimized, {
      contentType: optimized.type || file.type,
      cacheControl: '31536000',
      upsert: false,
    });
  if (error) throw error;
  const { data } = supabase.storage.from('listing-photos').getPublicUrl(path);
  return data.publicUrl;
}

export async function uploadProfileAvatar(userId, blob, previousAvatarUrl = '') {
  if (blob.size > MAX_UPLOAD_BYTES) {
    throw new Error('Profile photo must be under 5 MB.');
  }
  const path = `${userId}/avatar-${Date.now()}.jpg`;
  const { error } = await supabase.storage
    .from('profile-photos')
    .upload(path, blob, { contentType: 'image/jpeg', upsert: false });
  if (error) throw error;

  const { data } = supabase.storage.from('profile-photos').getPublicUrl(path);
  const newUrl = data.publicUrl;

  const oldPath = extractStoragePath(previousAvatarUrl, 'profile-photos');
  if (oldPath && oldPath.startsWith(`${userId}/`)) {
    await supabase.storage.from('profile-photos').remove([oldPath]).catch(() => {});
  }
  return newUrl;
}

// ─── Profiles & Username Check ────────────────────────────────────────────────

export async function checkUsernameAvailable(username) {
  const clean = String(username || '').trim();
  if (clean.length < 3) return true;
  // Escape LIKE wildcards so underscores in usernames (e.g. john_doe) match literally
  const escaped = clean.replace(/[\\%_]/g, '\\$&');
  const { data, error } = await supabase
    .from('profiles')
    .select('id')
    .ilike('username', escaped)
    .limit(1);
  if (error) return true;
  return !data || data.length === 0;
}

export async function fetchProfilesByIds(ids) {
  const unique = [...new Set(ids.filter(Boolean))];
  if (unique.length === 0) return new Map();
  const { data } = await supabase
    .from('profiles')
    .select('id,username,org_name,account_type,avatar_url,is_verified,transfers_completed')
    .in('id', unique);
  return new Map((data || []).map((p) => [p.id, p]));
}

// ─── Messages & Notifications ─────────────────────────────────────────────────

export async function sendChatMessage({ listingId, sender, receiverId, text }) {
  const senderName = sender.username || sender.org_name || 'Member';
  const { data, error } = await supabase
    .from('messages')
    .insert({
      listing_id: listingId,
      sender_id: sender.id,
      sender_name: senderName,
      sender_avatar_url: sender.avatar_url || '',
      receiver_id: receiverId,
      message_text: text,
      read_by: [sender.id],
    })
    .select('*')
    .single();
  if (error) throw error;

  if (import.meta.env.VITE_ENABLE_EMAIL_NOTIFICATIONS === 'true') {
    invokeFunction('send-email', {
      listing_id: listingId,
      recipient_id: receiverId,
      message_preview: text.slice(0, 240),
    }).catch(() => {});
  }

  return data;
}

export async function markMessagesAsRead(messages, userId) {
  const unread = messages.filter(
    (m) => m.receiver_id === userId && !(Array.isArray(m.read_by) && m.read_by.includes(userId))
  );
  if (unread.length === 0) return;
  await Promise.all(
    unread.map((m) =>
      supabase
        .from('messages')
        .update({
          read_by: [...new Set([...(Array.isArray(m.read_by) ? m.read_by : []), userId])],
        })
        .eq('id', m.id)
    )
  );
}

// ─── GDPR Data Export & Account Deletion ──────────────────────────────────────

export async function exportUserData(user) {
  const [profileRes, privateRes, listingsRes, claimsRes, messagesRes, notifsRes, savedRes] =
    await Promise.all([
      supabase.from('profiles').select('*').eq('id', user.id).maybeSingle(),
      supabase.from('profile_private').select('*').eq('user_id', user.id).maybeSingle(),
      supabase.from('listings').select(PUBLIC_LISTING_COLS).eq('owner_id', user.id),
      supabase.from('listing_claims').select('listing_id,status,created_at,verified_at').eq('claimer_id', user.id),
      supabase
        .from('messages')
        .select('id,listing_id,sender_id,receiver_id,message_text,created_at')
        .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`)
        .limit(500),
      supabase
        .from('notifications')
        .select('id,type,message,listing_id,read,created_at')
        .eq('recipient_id', user.id),
      supabase
        .from('saved_listings')
        .select('listing_id,created_at')
        .eq('user_id', user.id),
    ]);

  return {
    exported_at: new Date().toISOString(),
    profile: profileRes.data || null,
    private_contact: privateRes.data || null,
    listings: listingsRes.data || [],
    claims: claimsRes.data || [],
    saved_listings: savedRes.data || [],
    messages: messagesRes.data || [],
    notifications: notifsRes.data || [],
  };
}

export function deleteAccountPermanently() {
  return invokeFunction('delete-account', {});
}

// ─── Admin Moderation ─────────────────────────────────────────────────────────

export async function fetchAdminModerationData() {
  const [listingsRes, flagsRes, profilesRes, privateRes, errorsRes] = await Promise.all([
    supabase
      .from('listings')
      .select(PUBLIC_LISTING_COLS)
      .order('flags', { ascending: false })
      .order('created_at', { ascending: false }),
    supabase
      .from('listing_flags')
      .select('id,listing_id,user_id,reason,created_at')
      .order('created_at', { ascending: false }),
    supabase
      .from('profiles')
      .select('id,username,org_name,account_type,region,is_verified,transfers_completed,role,created_at')
      .order('created_at', { ascending: false }),
    supabase
      .from('profile_private')
      .select('user_id,email,phone,institution_domain,tax_id'),
    supabase
      .from('client_errors')
      .select('id,source,message,stack,route,user_id,user_agent,created_at')
      .order('created_at', { ascending: false })
      .limit(100),
  ]);

  if (listingsRes.error) throw listingsRes.error;
  const privateMap = new Map(
    (privateRes.data || []).map((p) => [p.user_id, p])
  );
  const profiles = (profilesRes.data || []).map((p) => ({
    ...p,
    ...(privateMap.get(p.id) || {}),
  }));

  return {
    listings: listingsRes.data || [],
    flags: flagsRes.data || [],
    profiles,
    errors: errorsRes.data || [],
  };
}

export async function clearClientErrors() {
  const { error } = await supabase
    .from('client_errors')
    .delete()
    .not('id', 'is', null);
  if (error) throw error;
}

export async function moderateListing(listingId, moderationStatus, note = '', currentStatus = null) {
  const patch = {
    moderation_status: moderationStatus,
    moderation_note: note || null,
  };
  // Preserve active pending/transferred statuses when approving or flagging;
  // only change listing status when removing or restoring a previously removed listing.
  if (moderationStatus === 'removed') {
    patch.status = 'removed';
  } else if (moderationStatus === 'approved' && currentStatus === 'removed') {
    patch.status = 'available';
  }

  const { data, error } = await supabase
    .from('listings')
    .update(patch)
    .eq('id', listingId)
    .select(PUBLIC_LISTING_COLS)
    .single();
  if (error) throw error;
  return data;
}

export async function setInstitutionVerified(profileId, isVerified) {
  const { data, error } = await supabase
    .from('profiles')
    .update({ is_verified: isVerified })
    .eq('id', profileId)
    .select('id,is_verified')
    .single();
  if (error) throw error;
  return data;
}

export function runAdminReleaseExpiredClaims() {
  return invokeFunction('admin-maintenance', { action: 'release_expired_claims' });
}

export function runAdminCleanupOrphanStorage() {
  return invokeFunction('admin-maintenance', { action: 'cleanup_orphan_storage' });
}
