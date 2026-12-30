// Eqovely — Supabase Edge Function: send-email
// Locked-down transactional email notifier (Resend free tier — 3,000 emails/mo).
// Never accepts arbitrary recipient emails or raw HTML from the browser.
// Resolves recipient email server-side from verified conversation participants only.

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

function escapeHtml(str: string): string {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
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
    const sender = authData.user;

    const { listing_id, recipient_id, message_preview } = await req.json().catch(() => ({}));
    if (!listing_id || !recipient_id || !message_preview) {
      return json({ error: "Missing listing_id, recipient_id, or message_preview" }, 400);
    }
    if (recipient_id === sender.id) {
      return json({ skipped: true, reason: "self_notification" });
    }

    // Verify listing exists and sender is a legitimate participant in this thread
    const { data: listing } = await admin
      .from("listings")
      .select("id, title, owner_id, claimer_id")
      .eq("id", listing_id)
      .maybeSingle();

    if (!listing) {
      return json({ error: "Listing not found" }, 404);
    }

    const isListingParticipant =
      (sender.id === listing.owner_id || recipient_id === listing.owner_id);
    if (!isListingParticipant) {
      return json({ error: "Not authorized to notify this recipient for this listing" }, 403);
    }

    // Verify a recent message actually exists between sender and recipient on this listing
    const { data: recentMsg } = await admin
      .from("messages")
      .select("id")
      .eq("listing_id", listing_id)
      .eq("sender_id", sender.id)
      .eq("receiver_id", recipient_id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!recentMsg) {
      return json({ error: "No matching message found" }, 403);
    }

    const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
    const FROM_EMAIL = Deno.env.get("FROM_EMAIL") || "onboarding@resend.dev";

    if (!RESEND_API_KEY) {
      // Gracefully skip while transactional email domain isn't configured yet
      return json({ skipped: true, reason: "email_not_configured" }, 200);
    }

    // Resolve recipient email server-side
    const { data: recipientUser } = await admin.auth.admin.getUserById(recipient_id);
    const toEmail = recipientUser?.user?.email;
    if (!toEmail) {
      return json({ skipped: true, reason: "recipient_email_unavailable" }, 200);
    }

    const { data: senderProfile } = await admin
      .from("profiles")
      .select("username, org_name")
      .eq("id", sender.id)
      .maybeSingle();
    const senderDisplay =
      senderProfile?.org_name || senderProfile?.username || "An Eqovely member";

    const safeTitle = escapeHtml(listing.title || "a listing");
    const safeSender = escapeHtml(senderDisplay);
    const safePreview = escapeHtml(String(message_preview).slice(0, 240));

    const html = `
      <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:520px;margin:0 auto;padding:24px;color:#111827">
        <div style="border-bottom:2px solid #111827;padding-bottom:12px;margin-bottom:20px">
          <strong style="font-size:18px;color:#111827">Eqovely</strong>
          <span style="color:#6B7280;font-size:12px;font-weight:600;margin-left:8px">New Message</span>
        </div>
        <p style="font-size:14px;line-height:1.6">
          <strong>${safeSender}</strong> sent you a message about <strong>${safeTitle}</strong>:
        </p>
        <blockquote style="border-left:3px solid #111827;margin:16px 0;padding:10px 14px;background:#F7F8F9;color:#374151;font-size:14px;border-radius:0 8px 8px 0">
          ${safePreview}${String(message_preview).length > 240 ? "…" : ""}
        </blockquote>
        <p style="font-size:13px;color:#6B7280">Sign in to Eqovely to reply and coordinate handoff.</p>
        <p style="font-size:11px;color:#6B7280;margin-top:24px;border-top:1px solid #E5E7EB;padding-top:12px">
          Eqovely Free Surplus Marketplace · Questions or feedback? Email eqovely@gmail.com.
        </p>
      </div>
    `;

    const resendRes = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: `Eqovely <${FROM_EMAIL}>`,
        to: [toEmail],
        subject: `New message about "${listing.title}" on Eqovely`,
        html,
      }),
    });

    const data = await resendRes.json().catch(() => ({}));
    if (!resendRes.ok) {
      console.error("Resend error:", data);
      return json({ error: "Email delivery failed" }, 502);
    }

    return json({ success: true, id: data.id }, 200);
  } catch (err) {
    console.error("send-email error:", err);
    return json({ error: "Internal server error" }, 500);
  }
});
