// Eqovely — Supabase Edge Function: admin-maintenance
// Strictly gated to authenticated users with JWT app_metadata.role === "admin".
// Actions:
//   - release_expired_claims: immediately releases any pending claims past expires_at
//   - cleanup_orphan_storage: deletes unreferenced files from listing-photos & profile-photos via Storage API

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

function extractPath(url: string, bucket: string): string | null {
  if (!url || typeof url !== "string") return null;
  const marker = `/storage/v1/object/public/${bucket}/`;
  const idx = url.indexOf(marker);
  if (idx === -1) return null;
  return decodeURIComponent(url.slice(idx + marker.length));
}

async function listAllBucketPaths(
  admin: ReturnType<typeof createClient>,
  bucket: string,
  prefix = ""
): Promise<string[]> {
  const paths: string[] = [];
  let offset = 0;
  const limit = 200;

  while (true) {
    const { data, error } = await admin.storage.from(bucket).list(prefix, { limit, offset });
    if (error || !data || data.length === 0) break;

    for (const item of data) {
      const fullPath = prefix ? `${prefix}/${item.name}` : item.name;
      // Folders in Supabase Storage have id === null
      if (item.id === null) {
        const nested = await listAllBucketPaths(admin, bucket, fullPath);
        paths.push(...nested);
      } else {
        paths.push(fullPath);
      }
    }
    if (data.length < limit) break;
    offset += limit;
  }

  return paths;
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
    if (authData.user.app_metadata?.role !== "admin") {
      return json({ error: "Administrator privileges required" }, 403);
    }

    const payload = await req.json().catch(() => ({}));
    const action = String(payload.action || "");

    if (action === "release_expired_claims") {
      const nowIso = new Date().toISOString();
      const { data: expired } = await admin
        .from("listing_claims")
        .select("id, listing_id, owner_id, claimer_id")
        .eq("status", "pending")
        .lt("expires_at", nowIso);

      let released = 0;
      for (const row of expired || []) {
        await admin.from("listing_claims").delete().eq("id", row.id);
        await admin
          .from("listings")
          .update({ status: "available", claimer_id: null, claim_reason: null })
          .eq("id", row.listing_id)
          .in("status", ["pending", "claimed"]);
        released += 1;
      }

      return json({ ok: true, released });
    }

    if (action === "cleanup_orphan_storage") {
      const [listingsRes, profilesRes] = await Promise.all([
        admin.from("listings").select("images, image_url"),
        admin.from("profiles").select("avatar_url"),
      ]);

      const referencedListingPaths = new Set<string>();
      for (const row of listingsRes.data || []) {
        if (Array.isArray(row.images)) {
          for (const u of row.images) {
            const p = extractPath(u, "listing-photos");
            if (p) referencedListingPaths.add(p);
          }
        }
        if (row.image_url) {
          try {
            const parsed = JSON.parse(row.image_url);
            const arr = Array.isArray(parsed) ? parsed : [parsed];
            for (const u of arr) {
              const p = extractPath(u, "listing-photos");
              if (p) referencedListingPaths.add(p);
            }
          } catch {
            const p = extractPath(row.image_url, "listing-photos");
            if (p) referencedListingPaths.add(p);
          }
        }
      }

      const referencedProfilePaths = new Set<string>();
      for (const p of profilesRes.data || []) {
        const path = extractPath(p.avatar_url, "profile-photos");
        if (path) referencedProfilePaths.add(path);
      }

      let removedListingPhotos = 0;
      let removedProfilePhotos = 0;

      const allListingFiles = await listAllBucketPaths(admin, "listing-photos");
      const orphanListingFiles = allListingFiles.filter((p) => !referencedListingPaths.has(p));
      for (let i = 0; i < orphanListingFiles.length; i += 100) {
        const batch = orphanListingFiles.slice(i, i + 100);
        const { error } = await admin.storage.from("listing-photos").remove(batch);
        if (!error) removedListingPhotos += batch.length;
      }

      const allProfileFiles = await listAllBucketPaths(admin, "profile-photos");
      const orphanProfileFiles = allProfileFiles.filter((p) => !referencedProfilePaths.has(p));
      for (let i = 0; i < orphanProfileFiles.length; i += 100) {
        const batch = orphanProfileFiles.slice(i, i + 100);
        const { error } = await admin.storage.from("profile-photos").remove(batch);
        if (!error) removedProfilePhotos += batch.length;
      }

      return json({
        ok: true,
        removed_listing_photos: removedListingPhotos,
        removed_profile_photos: removedProfilePhotos,
        total_removed: removedListingPhotos + removedProfilePhotos,
      });
    }

    return json({ error: "Unsupported action" }, 400);
  } catch (err) {
    console.error("admin-maintenance error:", err);
    return json({ error: "Internal server error" }, 500);
  }
});
