# Smart Campus Reporting (Next.js + Supabase)

A Next.js port of the Laravel **Smart Campus Reporting** application. It keeps the same
UI, workflow, roles, duplicate-detection rules, and statistics, and adds a public
self-service **sign-up** flow for reporter (`pelapor`) accounts.

- **Framework:** Next.js 15 (App Router, JavaScript) + React 19
- **Styling:** Tailwind CSS 3.4 (component classes in `app/globals.css`)
- **Database & storage:** Supabase (Postgres + private Storage bucket)
- **Auth:** custom username/password auth, bcrypt hashes, signed JWT session cookie
- **Mutations:** React Server Actions
- **Charts:** Chart.js
- **AI duplicate check:** Google Gemini (fail-open, retried by cron)

## Features

### Public
- Landing page and public report catalog (`/laporan`)
- Filter by status (`aktif`, `selesai`, `semua`), keyword, and facility category
- Public report detail with progress timeline, supporter count, support/subscribe actions

### Pelapor (reporter)
- Dashboard with personal statistics and recent reports
- Create a report with facility, location detail, description, and a mandatory photo
- Duplicate check result page ("Laporan serupa sudah ada") with watch-notification opt-in
- My reports list (reports owned or supported), filters, and pagination
- Report detail with status timeline, duplicate-check result, supporters, and feedback
- In-app notifications (polled every 30 seconds)

### Sarpras (facility staff)
- Dashboard with statistics and charts
- All reports list with search/filter
- Report detail: set priority, advance status, merge into a parent report, view duplicate checks
- Duplicate review queue (`needs_review`) with confirm/reject decisions
- Notifications

### Superadmin
- Global dashboard
- Account management (create, edit, activate/deactivate, reset password)
- Master data: categories, locations, facilities, priorities
- Duplicate-check log
- Notifications

### Automation
- `GET /api/cron/run` delivers pending notifications, retries failed AI checks (max 3),
  and cleans up photos of reports that were never created.
- Protected by `Authorization: Bearer <CRON_SECRET>`; scheduled in `vercel.json`.

## Project structure

```
app/
  (public)/laporan/...        public catalog and report detail
  (dashboard)/...             pelapor, sarpras, superadmin, notifications, profile
  actions/                    server actions (auth, reports, sarpras, admin, profile)
  api/photo/[id]/             authorized photo streaming (signed URL redirect)
  api/notifications/poll/     unread count + latest notifications
  api/cron/run/               scheduled maintenance endpoint
components/                   UI components (shell, badges, forms, chart, ...)
lib/                          data access, auth, report workflow, Gemini, statistics
supabase/schema.sql           full database schema, triggers, RLS, storage bucket
scripts/seed.mjs              roles, priorities, master data, demo users, bucket
middleware.js                 route protection and role gating
```

## 1. Prerequisites

- Node.js **18.18+** (Node 20/22 recommended)
- A Supabase project (free tier is enough)
- Optional: Gemini API key for duplicate detection
- Optional: Resend API key for email delivery

## 2. Create the database

1. Open your Supabase project → **SQL Editor**.
2. Paste the contents of [`supabase/schema.sql`](supabase/schema.sql) and run it.
   This creates all tables, indexes, triggers, the `next_ticket_no()` function,
   RLS policies, and the private `report-photos` storage bucket.

> The app talks to Supabase with the **service role key**, so all access is
> server-side. RLS is enabled as a safety net and does not block the app.

## 3. Configure environment variables

Copy `.env.example` to `.env.local` and fill in the values:

```bash
cp .env.example .env.local
```

| Variable | Required | Description |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | yes | Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | yes | Service role key (server only) |
| `SUPABASE_STORAGE_BUCKET` | no | Defaults to `report-photos` |
| `AUTH_SECRET` | yes | Random 32+ char secret used to sign the session JWT. Must be identical for all deployments. |
| `GEMINI_API_KEY` | no | Enables AI duplicate detection. Without it, checks are stored as `CEK_AI_GAGAL` (fail-open). |
| `GEMINI_MODEL` | no | Defaults to `gemini-3.5-flash-lite` |
| `GEMINI_TIMEOUT_SECONDS` | no | Defaults to `8` |
| `DUP_THRESHOLD_CONFIRMED` | no | Defaults to `0.70` |
| `DUP_MAX_CANDIDATES` | no | Defaults to `10` |
| `REPORT_RATE_LIMIT_PER_HOUR` | no | Defaults to `5` |
| `REPORT_MAX_PHOTO_KB` | no | Defaults to `5120` (5 MB) |
| `CRON_SECRET` | yes for cron | Bearer token required by `/api/cron/run` |
| `RESEND_API_KEY` | no | Email delivery. Without it, notifications stay in-app. |
| `MAIL_FROM` | no | Sender for Resend |
| `SUPERADMIN_INITIAL_PASSWORD` | no | Seed password, defaults to `Superadmin123!` |
| `DEMO_PASSWORD` | no | Seed password for demo users, defaults to `Password123!` |

Generate a strong secret with:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

## 4. Install and seed

```bash
npm install
npm run seed
npm run dev
```

Open <http://localhost:3000>.

`npm run seed` is idempotent: it upserts roles, priorities, categories, locations,
facilities, and demo users, then creates the private storage bucket if missing.

### Demo accounts

| Role | Username | Password |
| --- | --- | --- |
| Superadmin | `superadmin` | `Superadmin123!` (or `SUPERADMIN_INITIAL_PASSWORD`) |
| Sarpras | `sarpras` | `Password123!` (or `DEMO_PASSWORD`) |
| Pelapor | `pelapor1` | `Password123!` (or `DEMO_PASSWORD`) |
| Pelapor | `pelapor2` | `Password123!` (or `DEMO_PASSWORD`) |

New accounts created from `/register` always get the `pelapor` role.

## 5. Build

```bash
npm run build
npm start
```

## 6. Deploy to Vercel

1. Push the project to a Git repository.
2. In Vercel, **Add New → Project** and import the repository. The framework is
   detected as Next.js; no build overrides are needed.
3. Add every required environment variable from the table above under
   **Settings → Environment Variables** (Production, Preview, and Development).
4. Deploy. Run `supabase/schema.sql` and `npm run seed` against the production
   Supabase project before the first login.
5. `vercel.json` registers a cron job every 15 minutes at `/api/cron/run`.
   Set `CRON_SECRET` in Vercel so the scheduled request carries
   `Authorization: Bearer <CRON_SECRET>` automatically.
   If your Vercel plan limits cron frequency, point any external scheduler
   (e.g. cron-job.org) at the same URL with the same `Authorization` header.

> Keep `SUPABASE_SERVICE_ROLE_KEY` and `AUTH_SECRET` server-only. Never prefix them
> with `NEXT_PUBLIC_`.

## How the main flows work

### Report lifecycle

`pending → diproses → selesai → closed`, plus `digabung` when a report is merged
into a duplicate parent. `closed` is set automatically after the owner submits
feedback. A priority must be set before a report can move to `diproses`, and a
pending duplicate review (`needs_review`) must be resolved first.

### Duplicate detection

When a reporter submits a report, the app compares it with up to 10 active
(`pending`/`diproses`) reports on the same facility using Gemini. A decision of
`duplicate` or `possible_duplicate` with confidence ≥ `DUP_THRESHOLD_CONFIRMED`
creates a confirmed duplicate check and **does not create a new report**; the
reporter is shown the existing report and can opt in to a completion notification.
If Gemini fails, the check is stored as `CEK_AI_GAGAL` and the report is created
(fail-open); the cron retries it up to 3 times.

### Photos

Photos are stored in the private Supabase Storage bucket and served through
`/api/photo/[id]`, which checks the session and the report policy before
redirecting to a short-lived signed URL. Public catalog pages never expose photos
or reporter identities.

## Useful scripts

```bash
npm run dev     # local development
npm run build   # production build
npm start       # run the production build
npm run seed    # seed Supabase
```
