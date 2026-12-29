<div align="center">

# Eqovely

**Bridging the resource gap, one transfer at a time.**

A nonprofit platform connecting people and organizations with surplus resources — from medical supplies to educational materials — to the schools, clinics, and individuals who need them most.

*Currently in active development.*

</div>

---

## Why I built this

I've watched the same problem play out in different forms: a school with broken equipment sitting two miles from a company throwing out the exact same equipment. A clinic short on supplies while a warehouse across town has a surplus expiring on a shelf. The resources already exist — they're just not connected to the people who need them.

Eqovely is my attempt to close that gap. Not with donations in the traditional sense, but with a structured, verified system for redistributing surplus — matching donors with recipients based on category, region, and need, and giving both sides a secure, accountable way to complete the handoff.

I'm building this because I believe access to basic resources shouldn't be limited by geography or luck, and because a well-designed piece of software can actually make a dent in that problem.

— Younus Hassen Abdulkadir

---

## What it does

- **Donors** — individuals, companies, and labs — list surplus items: technology, furniture, medical supplies, office equipment, food, clothing, educational materials, and more.
- **Recipients** — schools, nonprofits, clinics, and individuals — browse listings by category and region, and claim what they need.
- **Server-escrowed 6-digit PIN handshake:** Claiming an item atomically generates a cryptographically random 6-digit PIN on a Supabase Edge Function. Only the recipient can read the PIN (`listing_claims` RLS), and the donor enters it in person to verify the handoff with constant-time hash comparison and 5-attempt lockout protection.
- **Built-in real-time messaging & notifications** via Supabase Realtime let donors and recipients coordinate pickup directly on the platform without exposing personal phone numbers or emails publicly.
- **Admin moderation panel** lets verified admins review flagged listings, approve or remove items, and verify institutional accounts.
- **Impact dashboard** tracks listings posted, items claimed, and estimated waste diverted — with verified Impact Certificates and exportable reports.

## Security & architecture highlights

- **Row Level Security on every table:** Public profiles (`profiles`) are strictly separated from private PII (`profile_private`) and donor contact details (`listing_contacts`, readable only by the donor, active claimer, or admin). Database triggers enforce valid listing state transitions and prevent privilege escalation.
- **Edge Function verification & GDPR deletion:** Transfer claims/PIN verification (`transfer-handshake`), authenticated transactional emails (`send-email`), and complete account + storage erasure (`delete-account`) all run server-side inside Supabase Edge Functions (`supabase/functions/`).
- **Accessible by default:** Native `<dialog>` modals with top-layer focus management, ARIA live regions for notifications, skip links, and keyboard-first navigation.
- **Zero-cost stack:** Built to run completely within Supabase Free, Vercel Hobby Free, GitHub Actions Free, and Resend Free (3,000 emails/month once a custom domain is connected).

## Tech stack

| | |
|---|---|
| **Frontend** | React 19, Vite, Tailwind CSS v4 (build-time) |
| **Backend** | Supabase (PostgreSQL, Auth, Realtime, Storage, Edge Functions) |
| **Testing & CI** | Vitest, Testing Library, ESLint 9, GitHub Actions |
| **Security** | Strict PostgreSQL RLS, server-escrowed SHA-256 PIN handshake, CSP/COOP/CORP headers (`vercel.json`) |

## Roadmap

- [x] Core marketplace — listing, browsing, claiming, deep links (`?listing=`)
- [x] Hardened Row Level Security & PII separation across all tables and Storage buckets
- [x] Real-time messaging and live notification bell
- [x] Server-escrowed 6-digit PIN transfer verification with lockout protection
- [x] Password reset, email confirmation, and complete GDPR data export + account deletion
- [x] Admin moderation dashboard (flag queue & institutional verification)
- [x] Automated unit & integration tests + GitHub Actions CI
- [ ] Custom domain + Resend transactional email (`RESEND_API_KEY`)
- [ ] Multi-language support
- [ ] Public launch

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
  - `transfer-handshake` — atomic claim, constant-time PIN verify, and claim cancellation
  - `send-email` — authenticated transfer/message email notifications (optional `RESEND_API_KEY`)
  - `delete-account` — complete GDPR account, database, and Storage erasure

### Promoting an Admin account

Admin privileges are verified via `auth.users.raw_app_meta_data.role = 'admin'`. After signing up, promote your founder account once in the Supabase SQL Editor:

```sql
UPDATE auth.users
SET raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb
WHERE email = 'your-admin-email@example.com';

UPDATE public.profiles
SET role = 'admin'
WHERE id = (SELECT id FROM auth.users WHERE email = 'your-admin-email@example.com');
```

## Founder

**Younus Hassen Abdulkadir**  
Building Eqovely to make surplus resources reach the people who need them — no matter where they are.

---

<div align="center">
<sub>Built with the belief that access to resources shouldn't depend on geography.</sub>
</div>
