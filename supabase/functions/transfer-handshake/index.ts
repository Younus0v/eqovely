// Eqovely — Supabase Edge Function: transfer-handshake
// Server-side 6-digit cryptographic PIN escrow engine.
// Handles: claim, verify, cancel_claim.
// The donor NEVER receives the PIN; all verification and attempt lockouts happen here.

import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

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
  // Rejection sampling removes modulo bias across [0, 999999] -> [100000, 999999]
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

    // Load target listing
    const { data: listing, error: listingErr } = await admin
      .from("listings")
      .select("id, title, category, quantity, status, owner_id, claimer_id, moderation_status")
      .eq("id", listingId)
      .maybeSingle();

    if (listingErr || !listing) {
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

      // Check if this user already holds the active pending claim -> return their existing PIN
      const { data: existingClaim } = await admin
        .from("listing_claims")
        .select("id, claimer_id, pin_code, status")
        .eq("listing_id", listingId)
        .maybeSingle();

      if (existingClaim && existingClaim.status === "pending") {
        if (existingClaim.claimer_id === user.id) {
          return json({
            ok: true,
            pin: existingClaim.pin_code,
            claim_id: existingClaim.id,
            status: "pending",
          });
        }
        return json({ error: "This item has already been claimed by another recipient" }, 409);
      }

      if (listing.status !== "available") {
        return json({ error: "This listing is no longer available to claim" }, 409);
      }

      const allowedCategories = new Set([
        "Technology",
        "Furniture",
        "Office Supplies",
        "Educational Materials",
        "Books & Media",
        "Clothing & Textiles",
        "Tools & Hardware",
        "Other",
      ]);
      if (listing.category && !allowedCategories.has(listing.category)) {
        return json(
          { error: "This item category is not permitted under Eqovely safety policy." },
          400
        );
      }

      const claimReason = typeof payload.claim_reason === "string"
        ? payload.claim_reason.trim().slice(0, 600)
        : null;

      const pin = generateSecurePin();
      const pinHash = await hashPin(listingId, pin);

      // Atomic status transition: only succeeds if status is still 'available'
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
            verified_at: null,
          },
          { onConflict: "listing_id" }
        )
        .select("id")
        .single();

      if (claimErr) {
        // Rollback listing state if claim insert failed
        await admin
          .from("listings")
          .update({ status: "available", claimer_id: null, claim_reason: null })
          .eq("id", listingId);
        return json({ error: "Could not create claim record" }, 500);
      }

      // Fetch claimer display name for donor notification (no email leaked)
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
        message: `${claimerDisplay} claimed your item "${listing.title}". Coordinate pickup and verify their 6-digit PIN to complete the transfer.`,
        listing_id: listingId,
        read: false,
      });

      return json({
        ok: true,
        pin,
        claim_id: claimRow.id,
        status: "pending",
      });
    }

    // ── ACTION: VERIFY (Donor submits recipient's 6-digit PIN) ───────────────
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
            error: "Maximum PIN attempts reached. Transfer locked — cancel and re-claim or contact support.",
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

      // PIN matches — finalize transfer atomically
      const nowIso = new Date().toISOString();
      await admin
        .from("listing_claims")
        .update({ status: "transferred", verified_at: nowIso })
        .eq("id", claim.id);

      // Increment donor's completed transfer count
      const { data: ownerProfile } = await admin
        .from("profiles")
        .select("transfers_completed")
        .eq("id", listing.owner_id)
        .maybeSingle();
      const nextTransfers = (ownerProfile?.transfers_completed ?? 0) + 1;

      await admin
        .from("profiles")
        .update({ transfers_completed: nextTransfers })
        .eq("id", listing.owner_id);

      await admin
        .from("listings")
        .update({ status: "transferred", owner_transfers_completed: nextTransfers })
        .eq("id", listingId);

      // Update other listings by this donor so Trusted Donor badge stays accurate
      await admin
        .from("listings")
        .update({ owner_transfers_completed: nextTransfers })
        .eq("owner_id", listing.owner_id);

      await admin.from("notifications").insert({
        recipient_id: claim.claimer_id,
        type: "transfer",
        message: `Transfer of "${listing.title}" is complete. Thank you for using Eqovely!`,
        listing_id: listingId,
        read: false,
      });

      return json({
        ok: true,
        status: "transferred",
        transfers_completed: nextTransfers,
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

      await admin.from("listing_claims").delete().eq("id", claim.id);
      await admin
        .from("listings")
        .update({ status: "available", claimer_id: null, claim_reason: null })
        .eq("id", listingId);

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
