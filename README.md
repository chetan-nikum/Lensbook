# Lensbook – Photography Booking Platform

Book photographers for events. Customers browse portfolios, compare packages, pick a free date and track bookings and payments. Photographers manage requests, availability, packages, portfolio photos and earnings. Admins manage accounts, bookings, payments, categories, reports and moderation.

**Links:** [Live deployment](https://lensbook-swart.vercel.app) · [GitHub repository](https://github.com/chetan-nikum/Lensbook)

**Stack:** Next.js 15 (App Router) · React 19 · JavaScript · Supabase (PostgreSQL, Auth, Storage, Realtime) · plain CSS. The only new dependencies are `@supabase/supabase-js` and `@supabase/ssr`.

---

## 1. Quick start

Clone the repository:

```bash
git clone https://github.com/chetan-nikum/Lensbook.git
cd Lensbook
```

```bash
npm install
cp .env.example .env.local      # then fill in your Supabase values (section 2)
# apply the database (section 3)
npm run create-admin -- you@example.com "a-long-strong-password"
npm run dev                     # http://localhost:3000
```

Node 20.6 or newer is required (the scripts use `node --env-file`).

## 2. Environment variables

| Variable | Where it is used | Secret? |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | browser + server | no |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | browser + server (anon / publishable key) | no; access is limited by RLS |
| `NEXT_PUBLIC_SITE_URL` | auth email links, sitemap, SEO | no |
| `SUPABASE_SERVICE_ROLE_KEY` | **only** the scripts in `/scripts` | **yes** |

The web app never reads the service-role key. Do not prefix it with `NEXT_PUBLIC_` and do not add it to Vercel. `.env.local` is git-ignored.

Values come from Supabase Dashboard → Project Settings → API (the new `sb_publishable_…` / `sb_secret_…` keys work as well as the legacy JWT keys).

## 3. Supabase setup

### 3.1 Run the migrations

Run these files **in order**. Either paste each into Dashboard → SQL Editor → Run, or use the Supabase CLI (`supabase link --project-ref <ref>` then `supabase db push`).

1. `supabase/migrations/20261202000100_schema.sql` – tables, constraints, indexes, double-booking exclusion constraint
2. `supabase/migrations/20261202000200_functions.sql` – sign-up trigger, booking/payment/review/admin RPCs, audit log, directory view
3. `supabase/migrations/20261202000300_rls.sql` – privileges and Row Level Security for every table, Realtime for notifications
4. `supabase/migrations/20261202000400_storage.sql` – `portfolio` (5 MB) and `avatars` (2 MB) buckets with JPG/PNG/WebP-only policies

All files are safe to re-run.

### 3.2 Load the sample data

Run `supabase/seed.sql` in the SQL Editor. It adds the 7 photography categories and **5 demonstration photographers** (wedding, portrait, concert, event, corporate), each with a biography, location, specialty, 3 packages, 5–6 portfolio photos with captions, and some blocked dates.

> **Demo content.** These photographers are fictional. Their pictures are stock photos from [Pexels](https://www.pexels.com/license/), hot-linked from `images.pexels.com` and credited to their source page (and photographer where known). The site labels these profiles and photos as demo content and never says the fictional photographers took them. Delete them from Admin → Photographers (hide) or via SQL before going live.

### 3.3 Auth settings

Dashboard → Authentication:
- **URL Configuration:** set *Site URL* to your site, and add `http://localhost:3000/auth/callback` and `https://<your-domain>/auth/callback` to *Redirect URLs*.
- **Providers → Email:** enabled. With “Confirm email” on, new users get a confirmation link; with it off they are signed in straight away. Both flows are handled.
- For production email delivery, configure custom SMTP (Supabase's built-in sender is rate-limited).

### 3.4 Create the first admin (secure provisioning)

There is **no admin sign-up page**. The sign-up form only offers *customer* or *photographer*, the database trigger ignores any other value, and a column-level grant plus a trigger stop users changing their own `role` or `status`. Admins are created with the service-role key from your own machine:

```bash
npm run create-admin -- admin@example.com "at-least-12-characters" "Your Name"
```

If the email already has an account it is promoted. You can also promote an existing user from the SQL Editor:

```sql
update public.profiles set role = 'admin'
where id = (select id from auth.users where email = 'admin@example.com');
```

### 3.5 Optional: demo logins

```bash
npm run seed:demo-users
```

Creates `demo.customer@lensbook.test` / `DemoCustomer#2026` and `demo.photographer@lensbook.test` / `DemoPhotog#2026` (linked to the demo *Aarav Sandhu* profile) with a completed, a confirmed and a pending booking, payments and a review, all marked as demo data. Don't run this on a production project.

## 4. Deploying to Vercel

The project is deployed at [lensbook-swart.vercel.app](https://lensbook-swart.vercel.app).

To create or update the deployment:

1. Push changes to the [`main`](https://github.com/chetan-nikum/Lensbook/tree/main) branch or import [Lensbook](https://github.com/chetan-nikum/Lensbook) in Vercel.
2. Add `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` and `NEXT_PUBLIC_SITE_URL=https://lensbook-swart.vercel.app`.
3. Deploy, then add `https://lensbook-swart.vercel.app/auth/callback` to Supabase **Redirect URLs** and set **Site URL** to `https://lensbook-swart.vercel.app`.
4. **Do not** add `SUPABASE_SERVICE_ROLE_KEY` to Vercel. Service-role credentials are used only by the local provisioning scripts.

## 5. What is where

```
app/                       routes (App Router)
  page.js                  home (database-driven)
  photographers/           search + filters (city, category, budget, sort) and [slug] profiles with SEO metadata + JSON-LD
  portfolio/  packages/    gallery with lightbox; side-by-side package comparison
  book/                    booking flow (customers only)
  login/ register/ forgot-password/ reset-password/ auth/callback/
  account/  notifications/
  dashboard/               /dashboard redirects by role
    customer/              bookings, booking detail (modify, cancel, pay*, review, report), payments ledger
    photographer/          overview + requests, bookings, availability, packages, portfolio uploads, earnings, profile
  admin/                   overview, accounts, photographers, bookings, payments, categories, reviews & photos, reports, activity log
  api/availability/        busy dates for the booking calendar (dates only, no booking details)
  sitemap.js robots.js
components/                UI (booking/, admin/, ui/ sub-folders)
lib/
  supabase/                browser, server and middleware clients
  actions/                 server actions (auth, bookings, photographer, account, admin), all re-check the session and role
  data/                    read queries
  auth.js                  getSession / requireRole / dashboard routing
  validation.js errors.js  input sanitising, friendly error messages
middleware.js              refreshes the session, redirects signed-out users from protected routes
supabase/migrations/       SQL migrations;  supabase/seed.sql  sample data
scripts/                   create-admin, seed-demo-users (service role, run locally only)
```

## 6. How the important rules are enforced

| Rule | Where |
|---|---|
| Three roles; nobody can make themselves admin | sign-up trigger accepts only customer/photographer; column grants + `guard_profile_update` trigger; admin only via script |
| Server-side role checks | every dashboard layout calls `requireRole`; every server action re-checks; every RPC re-checks `auth.uid()` |
| No double bookings | `booking_no_overlap` exclusion constraint on (photographer, date range) for pending/confirmed bookings, plus checks in `create_booking`/`modify_booking`; conflicts return a clear message |
| Bookings/payments cannot be tampered with | users have **no** insert/update rights on `bookings`/`payments`; all changes go through `create_booking`, `set_booking_status`, `modify_booking`, `record_payment` |
| Photographers touch only their own data | RLS on packages, portfolio, availability, profile; storage policies limit uploads to `portfolio/<their id>/` |
| Verified reviews only | `submit_review` requires a completed booking owned by the caller; `reviews.booking_id` is unique |
| Suspended/deactivated accounts | sign-in refused, RPCs refuse, photographer content hidden from the directory |
| Audit history | `audit_log` records bookings, status changes, payments/refunds, account management, price changes, categories, moderation |

**Booking statuses:** Pending → Confirmed / Rejected (photographer) · Pending/Confirmed → Cancelled (customer before the event day, photographer or admin) · Confirmed → Completed (after the event). A customer change of date or package sends a confirmed booking back to Pending.

**Payments:** no gateway is connected. Customers can only create **Simulated** records (labelled everywhere, “no money moves”). Photographers/admins record **Recorded manually** payments after money changes hands offline, and refunds. The booking tracks paid, refunded, balance and refund status (none / pending / partial / refunded); cancelling a paid booking sets the refund to pending. To add a gateway later (e.g. Razorpay), verify the webhook server-side and insert a payment row from a server route using a trusted key.

**Notifications:** in-app, created by the database for new requests, accept/decline, modifications, cancellations, payment updates, reviews and account changes. The unread badge updates live through Supabase Realtime, with a 60-second poll as a fallback. Email notifications are not included; Supabase Database Webhooks or an Edge Function on `notifications` inserts can add them.

## 7. Migrating from the old LocalStorage version

The previous version stored bookings only in the browser (`lensbook.bookings.v1`). When a customer signs in on that browser, their dashboard shows a one-time panel to:
- **Import** future-dated bookings as real booking requests (old photographer ids `p1`–`p5` map to the demo profiles, packages map by name; availability is re-checked),
- **Download a JSON backup**, or dismiss.

Old payments are not imported, because they were simulated and never verified. Nothing is deleted from the browser. Old links like `/book?photographer=p1&package=standard` still work. The obsolete `lib/store.js`, `lib/data.js` and the CSS placeholder `components/Frame.js` were removed.

## 8. Themes

Light (warm ivory, charcoal text, warm grey borders) and dark (deep charcoal, soft white text) are defined as CSS variables in `app/globals.css`. The toggle in the navigation saves the choice in `localStorage`; with no saved choice the OS setting is followed. A small inline script sets the theme before the first paint, so there is no flash of the wrong theme.

## 9. Checks performed

- All migrations and the seed applied twice to PostgreSQL 16 (with minimal Supabase stubs) without errors.
- Scripted SQL checks as anon, customers, a photographer and an admin: self-promotion to admin blocked; customers can't see each other's bookings or write bookings directly; overlapping bookings rejected by the RPC and by the raw exclusion constraint; blocked dates refused; payment, balance and refund rules; refund status transitions; verified-only, non-duplicate reviews; photographers can't edit other photographers' packages, portfolio or storage folders; uploads limited to image extensions; suspending a photographer hides them and blocks their writes; audit rows written.
- `next build` passes; protected routes redirect signed-out users to login; the theme follows the OS, persists and applies before JavaScript loads; pages render in both themes on desktop and a 390 px phone.
- Not run here: live sign-up email, Storage uploads and Realtime against a real Supabase project. Test these once the project is configured (section 3).
