# MovesEdu Immigration Platform

A multi-page immigration business platform: public website, free assessment, CRM, case management,
Kanban application board, client portal, messaging, content administration and role-based security.

**Stack:** Next.js 15 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · Supabase (Postgres, Auth, Storage, Realtime) · Lucide icons · dnd-kit.

## What is where

| Area | Routes |
|---|---|
| Public site | `/` · `/services` · `/services/[slug]` · `/opportunities` · `/news` · `/stories` · `/showreel` · `/about` · `/contact` · `/assessment` · `/help` |
| Staff workspace | `/cases` (grid/list, filters) · `/cases/new` · `/cases/[id]` (overview, documents, notes, timeline, messages) · `/clients` · `/board` · `/archive` · `/enquiries` · `/messages` · `/appointments` |
| Personal | `/saved` · `/notifications` · `/settings` · `/portal` (client portal) |
| Administration | `/admin` · `/admin/content/[type]` · `/admin/audit` · `/admin/support` · Settings → Company / Team / Roles & permissions |
| APIs | `/api/export/cases` (CSV, audited) · `/api/webhooks/whatsapp` · `/api/webhooks/email` |

Global search: **Ctrl/⌘ K** or **/** anywhere.

## Security model

* Roles: Super Admin, Company Admin, Immigration Consultant, Case Manager, Content Manager, Customer Support, Client Portal.
* Permissions live in `role_permissions` (editable by Super Admins) and are enforced **in Postgres with row-level security**
  on every table and storage bucket — the UI checks are convenience only.
* Consultants see only assigned cases and their clients' conversations; clients see only their own file and never internal notes.
* Case documents are in a private bucket; files open only through signed URLs that expire after two minutes.
* Database triggers write an append-only audit log (cases, documents, notes, roles, settings, content, exports),
  case stage history, and notifications.
* Success stories cannot be published unless verified (by a role holding `stories.verify`) **and** client consent is on file.

## Deploying to Supabase

1. Create a Supabase project and run the SQL files in `supabase/migrations/` in order (or `supabase db push`).
2. Copy `.env.example` to `.env.local` and fill in the Supabase URL and keys.
3. `npm install && npm run build && npm start` (or deploy to Vercel).
4. Create the first Super Admin: sign up at `/signup`, then in the Supabase SQL editor run
   `update profiles set role = 'super_admin' where email = 'you@your-domain';`
5. Sign in, open **Settings → Company**, upload the official MovesEdu logo, set brand colours and the verified contact details,
   then complete **About** content (team, journey, credentials) in Administration.
6. Optional: schedule `select public.dispatch_due_reminders();` with pg_cron (every 15 minutes). The app also dispatches due reminders when users load notifications.
7. Optional: configure WhatsApp Cloud API / Resend env vars and point the providers' webhooks at `/api/webhooks/*`.

Do **not** run `scripts/seed.ts` against production — it creates development accounts and fictional records (it refuses non-local URLs unless forced).

## Local development (without Docker)

`dev/local-stack/` runs a Supabase-compatible stack from release binaries: Postgres 16, Supabase Auth (GoTrue), PostgREST,
and a gateway that also implements the Storage API with the same RLS policies. (With Docker you can use `supabase start` instead.)

```bash
bash dev/local-stack/install.sh   # downloads Auth + PostgREST binaries into .local-stack/
bash dev/local-stack/reset.sh     # fresh database + migrations + seed
npm run dev
```

Development logins (password `MovesEdu-dev-2026`): `superadmin@example.com`, `admin@example.com`, `consultant@example.com`,
`consultant2@example.com`, `casemanager@example.com`, `content@example.com`, `support@example.com`, `client@example.com`.

## Tests

```bash
npx tsx tests/rls.test.ts     # 53 database security tests run as each role directly against the API
node tests/e2e.mjs            # 50 end-to-end UI workflow checks (run after reset.sh)
node tests/route-sweep.mjs    # every route × every role: status, redirects, browser errors
```

## Content policy built into the product

* No invented company facts: company profile, team, credentials, milestones and statistics start empty and show
  "add verified information" prompts to editors only. Only items marked verified appear publicly.
* The free assessment shows an indicative estimate with a clear not-legal-advice / no-guarantee disclaimer.
* Seeded news and opportunities are general process explainers linking to official government sources.
* Seeded images are Unsplash URLs (editable); every image falls back to a branded gradient if it cannot load.
