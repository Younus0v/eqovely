<div align="center">

# Eqovely

**Direct surplus redistribution — verified in person.**

A nonprofit platform connecting donors who have usable surplus technology, furniture, books, office gear, clothing, and tools directly with the schools, nonprofits, and communities that need them.

</div>

---

## Why I built this

I've watched the same problem play out over and over: a school struggling with outdated computers sitting two miles from an office retiring working laptops. A community library short on desks and books while a warehouse across town clears out usable inventory. The resources already exist — they just lack a direct, accountable bridge.

Eqovely is built to close that gap with zero fees, strict privacy isolation, and a two-key 6-digit PIN handoff so both sides verify every transfer in person.

— Younus Hassen Abdulkadir

---

## What it does

- **Donors** (individuals, businesses, and labs) publish usable, non-regulated surplus goods — **Technology, Furniture, Office Supplies, Educational Materials, Books & Media, Clothing & Textiles, Tools & Hardware, and Other** — with item condition, quantity, photos, and pickup options.
- **Recipients** (schools, nonprofits, and individuals) browse publicly, filter by category, region, or pickup method, save bookmarks, and claim items free.
- **Server-escrowed 6-digit PIN handshake:** Claiming an item atomically generates a cryptographically random 6-digit PIN in a Supabase Edge Function. Only the recipient can read the PIN (`listing_claims` RLS), claims are capped at 3 active pending reservations per recipient with automatic 7-day expiry (`pg_cron`), and the donor enters the PIN in person with constant-time SHA-256 verification and 5-attempt lockout protection.
- **Real-time messaging & notifications** via Supabase Realtime let both sides coordinate pickup while keeping personal email and phone numbers hidden from the public.
- **Strict Safety & Prohibited Items Policy:** High-liability and regulated goods (medical supplies, pharmaceuticals, food/beverages, live animals, hazardous materials, recalled gear) are prohibited in both Terms of Service and PostgreSQL constraints.
- **Private admin console & moderation:** Verified admins review flagged listings, verify institutional accounts, and access private platform impact metrics and exportable reports (hidden from public pages).
- **Cookieless analytics:** Powered by Vercel Web Analytics & Speed Insights (zero ad trackers).

## Tech stack

| | |
|---|---|
| **Frontend** | React 19, Vite, Tailwind CSS v4 |
| **Backend** | Supabase (PostgreSQL, Auth, Realtime, Storage, Edge Functions) |
| **Analytics** | Vercel Web Analytics & Speed Insights (cookieless) |
| **Testing & CI** | Vitest, Testing Library, ESLint 9, GitHub Actions |
| **Security** | Strict PostgreSQL RLS, server-escrowed PIN verification, CSP/COOP/CORP headers (`vercel.json`) |

## Roadmap

- [x] Core marketplace — listing, public preview, deep links (`?listing=`), bookmarks, editing, claiming
- [x] Hardened Row Level Security & PII separation across all tables and Storage buckets
- [x] Safe low-liability category enforcement + Prohibited Items & As-Is legal waiver
- [x] Real-time messaging and live notification bell
- [x] Server-escrowed 6-digit PIN transfer verification with lockout protection
- [x] Password reset, email confirmation, and complete GDPR data export + account deletion
- [x] Admin moderation dashboard (flag queue & institutional verification)
- [x] Automated unit & integration tests + GitHub Actions CI
- [x] Vercel Web Analytics & production deployment
- [ ] Custom domain + Resend transactional email (`RESEND_API_KEY`)
- [ ] Multi-language support

## Getting started

```bash
git clone https://github.com/Younus0v/eqovely.git
cd eqovely
cp .env.example .env
# Add your VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to .env
npm install
npm run dev
```

### Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start Vite development server |
| `npm run lint` | Run ESLint across `src/` |
| `npm test` | Run Vitest unit and integration test suite |
| `npm run build` | Compile production bundle with Tailwind CSS v4 |

### Database & Edge Functions

- Schema migrations live in [`supabase/migrations/`](./supabase/migrations/).
- Edge Functions live in [`supabase/functions/`](./supabase/functions/):
  - `transfer-handshake` — atomic claim (3-claim cap, 7-day expiry), constant-time PIN verify, and claim cancellation
  - `admin-maintenance` — admin-only expired claim release and orphaned Storage photo cleanup
  - `send-email` — authenticated transfer/message email notifications (optional `RESEND_API_KEY`)
  - `delete-account` — complete GDPR account, database, and Storage erasure

## Founder

**Younus Hassen Abdulkadir**  
Building Eqovely so access to usable surplus doesn't depend on geography.
