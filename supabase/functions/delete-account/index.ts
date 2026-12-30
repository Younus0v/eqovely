// Eqovely — Supabase Edge Function: delete-account
// Real GDPR account erasure: removes user Storage objects, releases pending claims,
// deletes user records across tables, and permanently deletes auth.users row.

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
    const userId = authData.user.id;
    const userEmail = authData.user.email || "";

    // 1. Clean up user-scoped Storage objects in both buckets
    for (const bucket of ["listing-photos", "profile-photos"]) {
      const { data: files } = await admin.storage.from(bucket).list(userId, { limit: 500 });
      if (files && files.length > 0) {
        const paths = files.map((f) => `${userId}/${f.name}`);
        await admin.storage.from(bucket).remove(paths);
      }
    }

    // 2. Release any pending claims this user holds on other donors' listings
    const { data: pendingClaims } = await admin
      .from("listing_claims")
      .select("id, listing_id")
      .eq("claimer_id", userId)
      .eq("status", "pending");

    if (pendingClaims && pendingClaims.length > 0) {
      const listingIds = pendingClaims.map((c) => c.listing_id);
      await admin
        .from("listings")
        .update({ status: "available", claimer_id: null, claim_reason: null })
        .in("id", listingIds)
        .in("status", ["pending", "claimed"]);
    }
    // Always remove all claim records tied to this user (pending & historical) for full GDPR erasure
    await admin.from("listing_claims").delete().eq("claimer_id", userId);

    // 3. Delete user notifications, bookmarks, flags, messages, error logs, listings, profiles
    await admin.from("client_errors").delete().eq("user_id", userId);
    await admin.from("notifications").delete().eq("recipient_id", userId);
    if (userEmail) {
      await admin.from("notifications").delete().eq("recipient_email", userEmail);
    }
    await admin.from("saved_listings").delete().eq("user_id", userId);
    await admin.from("listing_flags").delete().eq("user_id", userId);
    await admin
      .from("messages")
      .delete()
      .or(`sender_id.eq.${userId},receiver_id.eq.${userId}`);
    await admin.from("listings").delete().eq("owner_id", userId);
    await admin.from("profile_private").delete().eq("user_id", userId);
    await admin.from("profiles").delete().eq("id", userId);

    // 4. Permanently delete auth.users account
    const { error: delAuthErr } = await admin.auth.admin.deleteUser(userId);
    if (delAuthErr) {
      console.error("Failed to delete auth user:", delAuthErr);
      return json({ error: "Could not complete account deletion" }, 500);
    }

    return json({ ok: true, deleted: true }, 200);
  } catch (err) {
    console.error("delete-account error:", err);
    return json({ error: "Internal server error" }, 500);
  }
});
