import { EWASTE_WEIGHTS } from './constants';
import { escapeHtml, toSafeImageUrl } from './security';

export function timeAgo(dateStr) {
  if (!dateStr) return '';
  const diff = Math.max(0, Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000));
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 2592000) return `${Math.floor(diff / 86400)}d ago`;
  return `${Math.floor(diff / 2592000)}mo ago`;
}

export function parseListingImages(listing) {
  const rawList = [];
  if (Array.isArray(listing?.images) && listing.images.length > 0) {
    rawList.push(...listing.images);
  } else if (listing?.image_url) {
    try {
      const parsed = JSON.parse(listing.image_url);
      if (Array.isArray(parsed)) rawList.push(...parsed);
      else if (typeof parsed === 'string') rawList.push(parsed);
    } catch {
      rawList.push(listing.image_url);
    }
  }
  return rawList.map((u) => toSafeImageUrl(u)).filter(Boolean);
}

export function extractStoragePath(publicUrl, bucket) {
  if (!publicUrl || typeof publicUrl !== 'string') return null;
  const marker = `/storage/v1/object/public/${bucket}/`;
  const idx = publicUrl.indexOf(marker);
  if (idx === -1) return null;
  return decodeURIComponent(publicUrl.slice(idx + marker.length));
}

export function downloadImpactReport(listings) {
  const transferred = listings.filter((l) => l.status === 'transferred');
  const claimed = listings.filter(
    (l) => l.status === 'pending' || l.status === 'claimed' || l.status === 'transferred'
  );
  const eWaste = transferred.reduce(
    (sum, l) => sum + (EWASTE_WEIGHTS[l.category] || 3) * (l.quantity || 1),
    0
  );
  const orgs = new Set(
    listings.map((l) => l.owner_org_name || l.organization).filter(Boolean)
  ).size;
  const regions = new Set(
    listings.map((l) => l.region_country || l.owner_region).filter(Boolean)
  ).size;
  const date = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  const year = new Date().getFullYear();

  const html = `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"/>
<title>Eqovely Impact Report</title>
<style>
  body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;margin:0;padding:40px;color:#0f172a;background:#fff;}
  .header{background:linear-gradient(135deg,#1d4ed8,#1e40af);color:white;padding:40px;border-radius:16px;margin-bottom:32px;}
  .header h1{margin:0 0 8px;font-size:28px;font-weight:800;}
  .header p{margin:0;opacity:.9;font-size:14px;}
  .stats{display:grid;grid-template-columns:repeat(3,1fr);gap:16px;margin-bottom:32px;}
  .stat{background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:24px;text-align:center;}
  .stat .value{font-size:36px;font-weight:800;color:#1d4ed8;display:block;}
  .stat .label{font-size:12px;color:#64748b;font-weight:600;text-transform:uppercase;letter-spacing:.05em;margin-top:4px;}
  .section{margin-bottom:24px;}
  .section h2{font-size:16px;font-weight:700;color:#1e293b;border-bottom:2px solid #e2e8f0;padding-bottom:8px;margin-bottom:16px;}
  .row{display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid #f1f5f9;font-size:13px;}
  .footer{margin-top:40px;text-align:center;color:#94a3b8;font-size:11px;border-top:1px solid #e2e8f0;padding-top:20px;}
</style></head><body>
<div class="header">
  <h1>Eqovely Impact Report</h1>
  <p>Global Resource Redistribution Platform &nbsp;·&nbsp; Generated ${escapeHtml(date)}</p>
</div>
<div class="stats">
  <div class="stat"><span class="value">${transferred.length}</span><span class="label">Verified Transfers</span></div>
  <div class="stat"><span class="value">${eWaste.toLocaleString()} lbs</span><span class="label">Est. Waste Diverted</span></div>
  <div class="stat"><span class="value">${regions}</span><span class="label">Active Regions</span></div>
</div>
<div class="section">
  <h2>Platform Overview</h2>
  <div class="row"><span>Total Listings</span><span><strong>${listings.length}</strong></span></div>
  <div class="row"><span>Available Items</span><span><strong>${listings.filter((l) => l.status === 'available').length}</strong></span></div>
  <div class="row"><span>Active / Completed Claims</span><span><strong>${claimed.length}</strong></span></div>
  <div class="row"><span>Verified Transfers (PIN Confirmed)</span><span><strong>${transferred.length}</strong></span></div>
  <div class="row"><span>Participating Organizations</span><span><strong>${orgs}</strong></span></div>
</div>
<div class="footer">
  <p>Eqovely Nonprofit Resource Marketplace &nbsp;·&nbsp; &copy; ${year} Younus Abdulkadir</p>
</div>
</body></html>`;

  const blob = new Blob([html], { type: 'text/html' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Eqovely-Impact-Report-${Date.now()}.html`;
  a.click();
  URL.revokeObjectURL(url);
}
