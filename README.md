# TutorApp

A workspace for private tutors who teach online, with a private page for each student and one for
each parent.

- **Students**: your rate, lesson length and meeting link, and the parent they belong to. Brothers
  and sisters share one parent.
- **Lessons**: one-off or weekly. After a lesson you log what was covered and the homework.
- **Materials**: files, links and notes per student. Students can send files back.
- **Payments**: a logged lesson adds its price to the parent's balance; a recorded payment clears
  the oldest lessons first. Reminders are written for you to send by WhatsApp or email, one per
  parent however many children they have.
- **Student page** (`/s/<link>`): materials only. The student reviews everything shared with them,
  filters and searches it, uploads their own work, and sees the homework and the next lesson's
  Join button. Money never appears.
- **Parent page** (`/p/<link>`): payments first. One total for all their children, how to pay, each
  child's statement and lesson record, and ready-made messages to the tutor. No account needed for
  either page.
- **Calendar feeds**: tutors, students and parents can subscribe from Google, Apple or Outlook
  calendars.

## Stack

| Part | What |
| --- | --- |
| App | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4 |
| Database, sign-in, files | Supabase: Postgres with row level security, Auth (email and password), Storage (private bucket) |
| Hosting | Cloudflare Workers via `@opennextjs/cloudflare`, deployed by GitHub Actions |

## Run it locally

```bash
cp .env.example .env.local   # then fill in the Supabase values
npm install
npm run dev                  # http://localhost:3000
```

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm run lint` / `npm run typecheck` | Static checks |
| `npm test` | Unit tests for time zones, money, the balance ledger, links and calendar feeds |
| `npm run cf:build` | Build the Cloudflare Workers bundle |
| `npm run cf:preview` | Build it and run it in Cloudflare's local runtime (http://localhost:8787) |
| `npm run cf:deploy` | Build and deploy to Cloudflare |
| `node scripts/e2e.mjs` | Drives the real app in headless Chrome (needs a throwaway account in `.env.local`) |
| `node scripts/shots.mjs <dir> 1440x900 today=/today` | Saves screenshots |

## Supabase setup

Do this once per Supabase project.

### 1. Keys

In the Supabase dashboard, **Project Settings → API**, copy into `.env.local`:

- Project URL → `NEXT_PUBLIC_SUPABASE_URL`
- `anon` / publishable key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `service_role` / secret key → `SUPABASE_SERVICE_ROLE_KEY` (server only, never commit it)

### 2. Run the migrations

The migrations live in `supabase/migrations/` and run in filename order. Each one is
re-runnable: running it again changes nothing.

```bash
npx supabase login
npx supabase link --project-ref <your-project-ref>
npx supabase db push
```

Or without the CLI: open **SQL Editor** in the dashboard and run each file in order.

They create the tables, the row level security rules and the private `materials` storage bucket
(25 MB per file).

### 3. Auth settings

In **Authentication → URL Configuration**:

- **Site URL**: the live address
- **Redirect URLs**: add `http://localhost:3000/**` and `https://<the live address>/**`

In **Authentication → Sign In / Providers → Email**, "Confirm email" decides whether a new tutor
must click a link before their first sign-in. The app handles both settings.

Supabase's built-in email sender only allows a few emails per hour; set up a custom SMTP provider
under **Authentication → Emails** before real use.

The emails Supabase sends (confirm address, reset password) link to `/auth/callback`. With the
default templates the link must be opened in the same browser that asked for it. To make links
work on any device, change the template links to
`{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=recovery&next=/auth/new-password`
(and `type=email&next=/welcome` for the confirmation email).

## Deploying

The site is hosted on **Cloudflare Workers** (via `@opennextjs/cloudflare`). Each push to `main`
deploys automatically through GitHub Actions (`.github/workflows/deploy.yml`), once the settings
below exist. Pull requests never deploy.

In GitHub, **Settings → Secrets and variables → Actions**:

| Kind | Name | Value |
| --- | --- | --- |
| Variable | `CLOUDFLARE_ACCOUNT_ID` | The Cloudflare account ID. The deploy job is skipped until this exists |
| Variable | `NEXT_PUBLIC_SUPABASE_URL` | The Supabase project URL |
| Secret | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | The Supabase `anon` key |
| Secret | `CLOUDFLARE_API_TOKEN` | A Cloudflare API token from the "Edit Cloudflare Workers" template |

On the Worker in Cloudflare (set once, kept by every deploy), **Settings → Variables and
Secrets**, as type **Secret**: `SUPABASE_SERVICE_ROLE_KEY`. From a terminal:
`npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY`.

One caveat: the adapter marks Next.js "proxy" (`src/proxy.ts`) as experimental on Workers. Try
the Workers build locally with the same values in `.dev.vars` (git-ignored) and
`npm run cf:preview`.

### Cloudflare plan

A server-rendered page here uses 50 to 300 ms of CPU. Cloudflare's free Workers plan allows about
10 ms per request, with some slack; once a Worker goes over it consistently, requests are cut off
with a 503 ("Worker exceeded resource limits"). Light use gets by. For dependable use the account
needs the Workers Paid plan, which raises the limit to 30 seconds. Do not run `scripts/e2e.mjs`
against the live address; it refuses unless `E2E_ALLOW_REMOTE=1` is set.

### After the first deploy

1. Supabase → Authentication → URL Configuration: set **Site URL** to the live address and add
   `https://<live address>/**` to **Redirect URLs**.
2. Check `https://<live address>/robots.txt` says `Disallow: /`.
3. Create your account on the live site and add a first student.

## How it is put together

- `src/app/(app)` holds the tutor's screens (Today, Schedule, Students, Payments, Settings).
- `src/app/s/[token]` is the student page and `src/app/p/[token]` the parent page;
  `src/app/cal/[token]` serves calendar feeds.
- `src/lib/supabase/server.ts` is the client that acts as the signed-in tutor, so row level
  security applies to everything a tutor does. `src/lib/supabase/admin.ts` is the service-role
  client, used only where there is no account: student and parent pages, calendar feeds, student
  uploads and signing storage URLs. Each of those checks the secret in the link first.
- `src/lib/actions` are the server actions. `src/lib/data/queries.ts` holds the reads.
- `src/lib/ledger.ts` turns lessons and payments into a balance and decides which lessons are paid.
- `src/proxy.ts` refreshes the session and requires sign-in everywhere except the sign-in
  screens, student and parent pages and feeds.
- `PRODUCT.md` and `DESIGN.md` record what the product is for and how it should look.

## Things worth knowing

- Student links, parent links and calendar addresses are secrets. Anyone with the link can open
  it. A tutor can replace any of them at any time, which switches the old one off. A student's
  link never opens the money, and a parent's link never opens the files.
- The app does not send messages or take payments. It writes the message and records the money.
- One currency and one time zone per tutor.
