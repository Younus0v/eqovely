// Eqovely — Supabase Edge Function: transfer-handshake
// Server-side 6-digit cryptographic PIN escrow engine.
// Handles: claim (with max 3 active pending claims anti-hoarding cap & 7-day expiry),
// verify (constant-time SHA-256 + 5-attempt lockout), and cancel_claim.

import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const MAX_ACTIVE_PENDING_CLAIMS = 3;
const CLAIM_TTL_DAYS = 7;

const ALLOWED_CATEGORIES = new Set([
  "Technology",
  "Furniture",
  "Office Supplies",
  "Educational Materials",
  "Books & Media",
  "Clothing & Textiles",
  "Tools & Hardware",
  "Other",
]);

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function generateSecurePin(): string {
  const range = 900_000;
  const maxValid = Math.floor(0xffffffff / range) * range;
  const buf = new Uint32Array(1);
  let val = 0;
  do {
    crypto.getRandomValues(buf);
    val = buf[0];
  } while (val >= maxValid);
  return String(100_000 + (val % range));
}

async function hashPin(listingId: string, pin: string): Promise<string> {
  const data = new TextEncoder().encode(`${listingId}:${pin}`);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function timingSafeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function releaseExpiredClaims(admin: ReturnType<typeof createClient>) {
  const nowIso = new Date().toISOString();
  const { data: expired } = await admin
    .from("listing_claims")
    .select("id, listing_id, owner_id, claimer_id")
    .eq("status", "pending")
    .lt("expires_at", nowIso);

  if (!expired || expired.length === 0) return 0;

  for (const row of expired) {
    // Atomic claim deletion guarantees concurrent cron/edge invocations never double-notify
    const { data: deletedClaim } = await admin
      .from("listing_claims")
      .delete()
      .eq("id", row.id)
      .eq("status", "pending")
      .select("id")
      .maybeSingle();

    if (!deletedClaim) continue;

    const { data: listing } = await admin
      .from("listings")
      .select("title")
      .eq("id", row.listing_id)
      .maybeSingle();

    await admin
      .from("listings")
      .update({ status: "available", claimer_id: null, claim_reason: null })
      .eq("id", row.listing_id)
      .in("status", ["pending", "claimed"]);

    const title = listing?.title || "an item";
    await admin.from("notifications").insert([
      {
        recipient_id: row.owner_id,
        type: "claim",
        message: `The 7-day pickup window expired for "${title}". Your listing is available again.`,
        listing_id: row.listing_id,
        read: false,
      },
      {
        recipient_id: row.claimer_id,
        type: "claim",
        message: `Your 7-day pickup reservation for "${title}" expired and was automatically released.`,
        listing_id: row.listing_id,
        read: false,
      },
    ]);
  }
  return expired.length;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return json({ error: "Method not allowed" }, 405);
  }

  try {
    const authHeader = req.headers.get("Authorization") || "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
    if (!token) {
      return json({ error: "Authentication required" }, 401);
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
    const admin = createClient(supabaseUrl, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const { data: authData, error: authErr } = await admin.auth.getUser(token);
    if (authErr || !authData?.user) {
      return json({ error: "Invalid or expired session" }, 401);
    }
    const user = authData.user;
    const isAdmin = user.app_metadata?.role === "admin";

    const payload = await req.json().catch(() => ({}));
    const action = String(payload.action || "");
    const listingId = String(payload.listing_id || "").trim();

    if (!listingId) {
      return json({ error: "listing_id is required" }, 400);
    }

    // Release any expired 7-day claims opportunistically before processing claim/verify
    if (action === "claim" || action === "verify") {
      await releaseExpiredClaims(admin);
    }

    const { data: listing, error: listingErr } = await admin
      .from("listings")
      .select("id, title, category, quantity, status, owner_id, claimer_id, moderation_status")
      .eq("id", listingId)
      .maybeSingle();

    if (listingErr) {
      console.error("transfer-handshake listing lookup error:", listingErr);
      return json({ error: "Could not look up listing. Please try again." }, 500);
    }
    if (!listing) {
      return json({ error: "Listing not found" }, 404);
    }
    if (listing.moderation_status === "removed" && !isAdmin) {
      return json({ error: "This listing is no longer available" }, 410);
    }

    // ── ACTION: CLAIM ────────────────────────────────────────────────────────
    if (action === "claim") {
      if (listing.owner_id === user.id) {
        return json({ error: "You cannot claim your own listing" }, 400);
      }

      const { data: existingClaim } = await admin
        .from("listing_claims")
        .select("id, claimer_id, pin_code, status, expires_at")
        .eq("listing_id", listingId)
        .maybeSingle();

      if (existingClaim && existingClaim.status === "pending") {
        if (existingClaim.claimer_id === user.id) {
          return json({
            ok: true,
            pin: existingClaim.pin_code,
            claim_id: existingClaim.id,
            expires_at: existingClaim.expires_at,
            status: "pending",
          });
        }
        return json({ error: "This item has already been claimed by another recipient" }, 409);
      }

      if (listing.status !== "available") {
        return json({ error: "This listing is no longer available to claim" }, 409);
      }

      if (listing.category && !ALLOWED_CATEGORIES.has(listing.category)) {
        return json(
          { error: "This item category is not permitted under Eqovely safety policy." },
          400
        );
      }

      // Anti-hoarding cap: maximum 3 active pending claims per recipient at once
      if (!isAdmin) {
        const { count: activeClaimCount } = await admin
          .from("listing_claims")
          .select("id", { count: "exact", head: true })
          .eq("claimer_id", user.id)
          .eq("status", "pending");

        if ((activeClaimCount ?? 0) >= MAX_ACTIVE_PENDING_CLAIMS) {
          return json(
            {
              error: `You already have ${MAX_ACTIVE_PENDING_CLAIMS} active pending claims. Complete pickup or release one before claiming another item.`,
              limit_reached: true,
            },
            429
          );
        }
      }

      const claimReason = typeof payload.claim_reason === "string"
        ? payload.claim_reason.trim().slice(0, 600)
        : null;

      const pin = generateSecurePin();
      const pinHash = await hashPin(listingId, pin);
      const expiresAt = new Date(Date.now() + CLAIM_TTL_DAYS * 86_400_000).toISOString();

      const { data: updatedListing, error: updErr } = await admin
        .from("listings")
        .update({
          status: "pending",
          claimer_id: user.id,
          claim_reason: claimReason,
        })
        .eq("id", listingId)
        .eq("status", "available")
        .select("id")
        .maybeSingle();

      if (updErr || !updatedListing) {
        return json({ error: "Item was just claimed by someone else" }, 409);
      }

      const { data: claimRow, error: claimErr } = await admin
        .from("listing_claims")
        .upsert(
          {
            listing_id: listingId,
            owner_id: listing.owner_id,
            claimer_id: user.id,
            pin_code: pin,
            pin_hash: pinHash,
            claim_reason: claimReason,
            attempts: 0,
            max_attempts: 5,
            status: "pending",
            expires_at: expiresAt,
            verified_at: null,
          },
          { onConflict: "listing_id" }
        )
        .select("id, expires_at")
        .single();

      if (claimErr) {
        await admin
          .from("listings")
          .update({ status: "available", claimer_id: null, claim_reason: null })
          .eq("id", listingId);
        return json({ error: "Could not create claim record" }, 500);
      }

      const { data: claimerProfile } = await admin
        .from("profiles")
        .select("username, org_name")
        .eq("id", user.id)
        .maybeSingle();
      const claimerDisplay =
        claimerProfile?.org_name || claimerProfile?.username || "A recipient";

      await admin.from("notifications").insert({
        recipient_id: listing.owner_id,
        type: "claim",
        message: `${claimerDisplay} claimed your item "${listing.title}". Coordinate pickup within ${CLAIM_TTL_DAYS} days and verify their 6-digit PIN at handoff.`,
        listing_id: listingId,
        read: false,
      });

      return json({
        ok: true,
        pin,
        claim_id: claimRow.id,
        expires_at: claimRow.expires_at,
        status: "pending",
      });
    }

    // ── ACTION: VERIFY ───────────────────────────────────────────────────────
    if (action === "verify") {
      if (listing.owner_id !== user.id && !isAdmin) {
        return json({ error: "Only the listing donor can authorize this transfer" }, 403);
      }
      if (listing.status === "transferred") {
        return json({ error: "This transfer has already been completed" }, 409);
      }

      const submittedPin = String(payload.pin || "").replace(/\D/g, "");
      if (submittedPin.length !== 6) {
        return json({ error: "Please enter a valid 6-digit PIN" }, 400);
      }

      const { data: claim, error: claimFetchErr } = await admin
        .from("listing_claims")
        .select("id, claimer_id, pin_hash, attempts, max_attempts, status")
        .eq("listing_id", listingId)
        .maybeSingle();

      if (claimFetchErr || !claim || claim.status !== "pending") {
        return json({ error: "No active pending claim found for this listing" }, 404);
      }

      if (claim.attempts >= claim.max_attempts) {
        return json(
          {
            error: "Maximum PIN attempts reached. Transfer locked — release claim or contact support.",
            locked: true,
            attempts_remaining: 0,
          },
          429
        );
      }

      const submittedHash = await hashPin(listingId, submittedPin);
      if (!timingSafeEqualHex(submittedHash, claim.pin_hash)) {
        const nextAttempts = claim.attempts + 1;
        await admin
          .from("listing_claims")
          .update({ attempts: nextAttempts })
          .eq("id", claim.id);

        const remaining = Math.max(0, claim.max_attempts - nextAttempts);
        return json(
          {
            error:
              remaining > 0
                ? `Incorrect PIN. ${remaining} attempt${remaining === 1 ? "" : "s"} remaining.`
                : "Too many incorrect attempts. Transfer locked.",
            attempts_remaining: remaining,
            locked: remaining === 0,
          },
          400
        );
      }

      const nowIso = new Date().toISOString();
      // Atomic transition prevents double-counting transfers_completed on concurrent PIN verifies
      const { data: lockedClaim, error: lockErr } = await admin
        .from("listing_claims")
        .update({ status: "transferred", verified_at: nowIso })
        .eq("id", claim.id)
        .eq("status", "pending")
        .select("id")
        .maybeSingle();

      if (lockErr || !lockedClaim) {
        return json({ error: "This transfer has already been completed" }, 409);
      }

      const [{ data: ownerProfile }, { data: claimerProfile }] = await Promise.all([
        admin
          .from("profiles")
          .select("username, org_name, transfers_completed")
          .eq("id", listing.owner_id)
          .maybeSingle(),
        admin
          .from("profiles")
          .select("username, org_name, transfers_completed")
          .eq("id", claim.claimer_id)
          .maybeSingle(),
      ]);

      const nextOwnerTransfers = (ownerProfile?.transfers_completed ?? 0) + 1;
      const nextClaimerTransfers = (claimerProfile?.transfers_completed ?? 0) + 1;
      const ownerDisplay = ownerProfile?.org_name || ownerProfile?.username || "the donor";
      const claimerDisplay = claimerProfile?.org_name || claimerProfile?.username || "the recipient";

      await Promise.all([
        admin
          .from("profiles")
          .update({ transfers_completed: nextOwnerTransfers })
          .eq("id", listing.owner_id),
        claim.claimer_id && claim.claimer_id !== listing.owner_id
          ? admin
              .from("profiles")
              .update({ transfers_completed: nextClaimerTransfers })
              .eq("id", claim.claimer_id)
          : Promise.resolve(),
      ]);

      await admin
        .from("listings")
        .update({ status: "transferred", owner_transfers_completed: nextOwnerTransfers })
        .eq("id", listingId);

      await admin
        .from("listings")
        .update({ owner_transfers_completed: nextOwnerTransfers })
        .eq("owner_id", listing.owner_id);

      await admin.from("notifications").insert([
        {
          recipient_id: claim.claimer_id,
          type: "transfer",
          message: `Your 6-digit pickup code for "${listing.title}" was verified by ${ownerDisplay}. Handoff recorded!`,
          listing_id: listingId,
          read: false,
        },
        {
          recipient_id: listing.owner_id,
          type: "transfer",
          message: `Transfer of "${listing.title}" to ${claimerDisplay} was verified by 6-digit PIN and removed from the open marketplace.`,
          listing_id: listingId,
          read: false,
        },
      ]);

      return json({
        ok: true,
        status: "transferred",
        transfers_completed: nextOwnerTransfers,
        claimer_transfers_completed: nextClaimerTransfers,
        claimer_name: claimerDisplay,
        verified_at: nowIso,
      });
    }

    // ── ACTION: CANCEL_CLAIM ─────────────────────────────────────────────────
    if (action === "cancel_claim") {
      const { data: claim } = await admin
        .from("listing_claims")
        .select("id, owner_id, claimer_id, status")
        .eq("listing_id", listingId)
        .maybeSingle();

      if (!claim || claim.status !== "pending") {
        return json({ error: "No active pending claim to cancel" }, 404);
      }

      if (claim.claimer_id !== user.id && claim.owner_id !== user.id && !isAdmin) {
        return json({ error: "Not authorized to cancel this claim" }, 403);
      }

      // Atomic deletion prevents racing against simultaneous verify or double cancel clicks
      const { data: deletedClaim } = await admin
        .from("listing_claims")
        .delete()
        .eq("id", claim.id)
        .eq("status", "pending")
        .select("id")
        .maybeSingle();

      if (!deletedClaim) {
        return json({ error: "No active pending claim to cancel" }, 409);
      }

      await admin
        .from("listings")
        .update({ status: "available", claimer_id: null, claim_reason: null })
        .eq("id", listingId)
        .in("status", ["pending", "claimed"]);

      const notifyUserId = user.id === claim.claimer_id ? claim.owner_id : claim.claimer_id;
      await admin.from("notifications").insert({
        recipient_id: notifyUserId,
        type: "claim",
        message: `The pending claim on "${listing.title}" was cancelled and the item is available again.`,
        listing_id: listingId,
        read: false,
      });

      return json({ ok: true, status: "available" });
    }

    return json({ error: "Unsupported action. Use claim, verify, or cancel_claim." }, 400);
  } catch (err) {
    console.error("transfer-handshake error:", err);
    return json({ error: "Internal server error" }, 500);
  }
});
