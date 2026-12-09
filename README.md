# TutorApp

A workspace for private tutors who teach online, with a private page for each student and one for
each parent, and a public page a tutor can choose to publish so new students find them.

- **Students**: your rate, lesson length and meeting link, and the parent they belong to. Brothers
  and sisters share one parent.
- **Lessons**: one-off or weekly. After a lesson you log what was covered and the homework.
- **Groups**: students who take the same course, taught together. You schedule a group lesson
  once and it is on every student's page, with the group's meeting link as their Join button, so
  nothing has to be sent to each of them. Each student pays the same price per lesson, on their
  own parent's bill. One log records the lesson for everyone, with who came and who is charged.
  Students who join later get the group's lessons still to come; a new link or price reaches them
  too. A student's page and a parent's page show the group's name, never the other students.
- **Materials**: files, links and notes per student or group. Several files can go up together as
  one lesson, with a title and a short description, and stay together on the student's page.
  Students can send files back.
- **Payments**: each student is billed per lesson or a fixed fee per month. Per lesson, a logged
  lesson adds its price to the parent's balance. Monthly, the fee is added at the start of each
  month in the tutor's time zone (an hourly database job, `bill-monthly-fees`), lessons are not
  charged one by one, and a single extra lesson can still be charged when it is logged. A recorded
  payment clears the oldest charges first. Reminders are written for you to send by WhatsApp or email, one per
  parent however many children they have.
- **Student page** (`/s/<link>`): materials only. The student reviews everything shared with them,
  filters and searches it, uploads their own work, and sees the homework and the next lesson's
  Join button. Money never appears.
- **Parent page** (`/p/<link>`): payments first. One total for all their children, how to pay, each
  child's statement and lesson record, and ready-made messages to the tutor.
- **Calendar feeds**: tutors, students and parents can subscribe from Google, Apple or Outlook
  calendars. Calendar apps can't sign in, so a feed link works on its own.
- **Accounts for parents and students**: a tutor's student and parent links are invites. Signed
  out, a link shows only "Create a student account" (or parent) and "Sign in", nothing of the
  family's; the account kind comes from the link. Once signed in, the link is added to that
  account (`student_links`, `parent_links`) and they land on their Home (`/home`). From then on
  the page opens only for that account, or for the tutor whose record it is; another account
  opening it is refused, and the tutor can make a new link to invite someone else. Sign-up asks
  "I'm a tutor", "I'm a parent" or "I'm a student" (`accounts`; everyone who signed up before is
  a tutor). Parents and students never reach tutor pages; only a tutor account can become a tutor.
  A parent's Home shows every tutor: what each is owed and how to pay, a calendar of every
  child's lessons, and each child's homework and last lesson. A student's Home shows a calendar
  of every tutor's lessons with Join, the latest homework from each, and each tutor's groups and
  materials, where they also send work in; never money, as each page is read through its own
  link, as the link itself reads it. When a tutor replaces a link (or archives the student), the
  page drops off that account until the new link is opened. A parent or student can remove a
  tutor's page from their account; opening the link again puts it back.
  A student decides which parents see their lessons: on their Home they invite a parent by email
  (sent from their own email or WhatsApp), and only a parent's account with that address can
  accept (`family_links`). The parent then sees the child's lessons from every tutor the child's
  account holds, even one who never sent the parent a link: when, with whom, what each costs and
  whether it is paid, read-only, never the child's materials. Either of them can end it. Until a
  child links them, a parent's Home explains how.
  Signed in, a parent or student writes to a tutor from the directory with nothing to fill in:
  the name and email are the account's, and the message starts written. The request carries the
  account (the tutor sees only that it came from a parent's or student's account), and when the
  tutor uses **Add as student**, the new student's page (or, for a parent, the new parent page) is
  on that account's Home at once. Home lists the requests sent: waiting, added or declined. One
  marked as spam reads as waiting.
- **Public profile** (`/profile`): a tutor can list the courses they teach ("GCSE Maths", "IB
  Physics HL", "French conversation for adults") on a page of their own, `/t/<name>`, with a
  photo, a headline, a few words about them, the languages they teach in, and whether they teach
  online or in person. Nothing is public until they press Publish, and Unpublish takes all of it
  down at once. Their students, parents, lessons, files and money are never part of it.
- **Find a tutor** (`/find`): anyone can search the published tutors by subject, level or course,
  with no account. The search forgives accents, other spellings ("math", "maths") and typing
  mistakes, and can be narrowed to online, in person in a town, or a language.
- **Requests** (`/requests`): a visitor writes to a tutor from the tutor's page. The message lands
  in that tutor's Requests and on Today. "Add as student" opens the usual form with the student,
  the parent and the lesson length filled in; Decline and Spam clear it. The app writes the reply
  for WhatsApp or email and sends nothing itself.
- **Whiteboard** (`/whiteboard`): pen, a highlighter that tints writing without hiding it (Shift
  for a straight mark), straight lines, text, an eraser that cuts through ink, and
  pictures pasted, dropped or chosen from a file. A board is a set of pages, one in view at a time:
  add a page when you want one, and turn each upright (portrait) or sideways (landscape). The tools
  run along the top; pressing a tool opens its colours and sizes, which close as soon as you write.
  The select tool moves, resizes, turns, recolours, copies and deletes anything; Undo and Redo
  cover every change. Right-drag (or Space-drag, or two fingers) moves around; the mouse wheel, a
  pinch or Ctrl + scroll zooms. Boards are saved in the tutor's browser as they draw. Download and
  "Send" (to a student or a whole group) give one PDF with every page.

## Stack

| Part | What |
| --- | --- |
| App | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4 |
| Database, sign-in, files | Supabase: Postgres with row level security, Auth (email and password), Storage (private bucket) |
| Hosting | Cloudflare: the pages as static files, plus one small Worker (`src/worker`). Deployed by GitHub Actions |

## Run it locally

```bash
cp .env.example .env.local   # then fill in the Supabase values
cp .env.local .dev.vars      # the same values, for the Worker (git-ignored)
npm install
npm run cf:preview           # http://localhost:8787, the site exactly as Cloudflare serves it
```

While changing pages, `npm run dev` (http://localhost:3000) reloads as you type. It serves the
pages only; keep `npm run cf:preview` running next to it and files, student and parent pages and
calendar feeds are passed on to the Worker there.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server for the pages |
| `npm run build` | Builds the static site into `out/` |
| `npm run lint` / `npm run typecheck` | Static checks |
| `npm test` | Unit tests for time zones, money, the balance ledger, links, calendar feeds and what the Worker lets each private link read |
| `npm run cf:preview` | Builds the site and runs it with the Worker in Cloudflare's local runtime (http://localhost:8787) |
| `npm run cf:deploy` | Builds and deploys to Cloudflare |
| `node scripts/e2e.mjs` | Drives the real app in headless Chrome against `npm run cf:preview` (needs a throwaway account in `.env.local`) |
| `node scripts/cpu.mjs` | Measures the CPU each request costs the Worker, against `npm run cf:preview` |
| `node scripts/supabase-admin.mjs waiting` | Lists the tutors who published a profile and wait for your approval, with what their page says |
| `node scripts/supabase-admin.mjs approve <slug>` | Puts that tutor in the public search (`unapprove <slug>` takes them out) |
| `SHOTS_BASE_URL=http://localhost:8787 node scripts/shots.mjs <dir> 1440x900 today=/today` | Saves screenshots |

## Supabase setup

Do this once per Supabase project.

### 1. Keys

In the Supabase dashboard, **Project Settings → API**, copy into `.env.local`:

- Project URL → `NEXT_PUBLIC_SUPABASE_URL`
- publishable key (`sb_publishable_...`) → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- a secret key (`sb_secret_...`) → `SUPABASE_SERVICE_ROLE_KEY` (server only, never commit it)

The legacy `anon` and `service_role` keys are switched off in this project. To replace a secret
key that leaked: `node scripts/supabase-admin.mjs keys <new-name>` creates a new one and writes it
to `.env.local` and `.dev.vars`; then update the Worker secret (below) and delete the old key under
**Settings → API Keys**.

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

Run a new migration before the app version that needs it goes live. `20261116000300_groups.sql`,
`20261125000100_tutor_directory.sql`, `20261209000100_account_kinds.sql`,
`20261209000200_parent_links.sql`, `20261209000300_student_links.sql`,
`20261209000400_account_requests.sql` and `20261209000500_family_links.sql` only add tables,
columns and functions, so the version before them keeps working with them. To run one file:
`node scripts/supabase-admin.mjs migrate tutor_directory`.

### Approving tutors

A tutor's profile shows in the public search when two things are true: the tutor has published
it, and you have approved that tutor. Approval happens once per tutor; after it, their changes go
live straight away, and they can still unpublish and publish as they like.

```bash
node scripts/supabase-admin.mjs waiting              # who is waiting, and what their page says
node scripts/supabase-admin.mjs approve maria-georgiou
node scripts/supabase-admin.mjs unapprove maria-georgiou   # take a profile out of the search
```

The slug is the end of the tutor's address, `/t/<slug>`. A tutor cannot approve themselves: the
database does not let a tutor write that column.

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

The site is hosted on **Cloudflare**. Each push to `main` deploys automatically through GitHub
Actions (`.github/workflows/deploy.yml`), once the settings below exist. Pull requests never
deploy.

In GitHub, **Settings → Secrets and variables → Actions**:

| Kind | Name | Value |
| --- | --- | --- |
| Variable | `CLOUDFLARE_ACCOUNT_ID` | The Cloudflare account ID. The deploy job is skipped until this exists |
| Variable | `NEXT_PUBLIC_SUPABASE_URL` | The Supabase project URL. Built into the pages, and given to the Worker by the deploy |
| Secret | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | The Supabase publishable key |
| Secret | `CLOUDFLARE_API_TOKEN` | A Cloudflare API token from the "Edit Cloudflare Workers" template |

On the Worker in Cloudflare (set once, kept by every deploy), **Settings → Variables and
Secrets**, as type **Secret**: `SUPABASE_SERVICE_ROLE_KEY`. From a terminal:
`npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY`.

### Why the site is static

Cloudflare's free Workers plan allows about 10 ms of CPU per request, with some slack; once a
Worker goes over it consistently, requests are cut off with a 503 ("Worker exceeded resource
limits"). Rendering a page with Next.js inside the Worker cost 50 to 300 ms, and even a request
that rendered nothing cost more than the limit. So nothing is rendered there any more:

- `next build` writes every page as a static file (`output: "export"`). Cloudflare serves static
  files without starting the Worker, so opening a page costs no Worker CPU at all.
- A signed-in tutor's browser reads and writes Supabase directly. Row level security is what
  protects the data, not the page.
- The Worker (`src/worker/index.ts`) is a few hundred lines of plain `fetch`. It answers only what
  needs the service-role key: the data of the student and parent pages, signed links for files,
  calendar feeds, a visitor's request to a tutor and a tutor's public photo. Each costs about
  1 ms.
- The public search and a tutor's public page do not use the Worker at all. The visitor's browser
  asks the database directly, with the publishable key, which opens exactly two functions there
  (`find_tutors` and `tutor_page`).

Measured on the local Workers build with `node scripts/cpu.mjs` (a laptop is several times faster
than Cloudflare's machines, so compare the columns rather than reading them as live figures):

| Request | Rendered in the Worker (before) | Now |
| --- | --- | --- |
| `/today`, `/schedule`, `/students`, a student, `/payments` | 22 to 27 ms | 0, static file |
| `/s/<link>` student page | 13 ms | 0 for the page, about 1 ms for its data |
| `/p/<link>` parent page | 17 ms | 0 for the page, about 1 ms for its data |
| `/cal/<link>.ics` calendar feed | 8 ms | about 1 ms |
| A change (log a lesson, save settings) | 15 ms | 0, goes from the browser to Supabase |
| Open or upload a file | 8 ms or more | about 1 ms |
| `/find`, `/t/<name>`, a search | (new) | 0, static file; the search goes from the browser to Supabase |
| A visitor's request to a tutor | (new) | about 1 ms: checks, one hash, one database call |

When adding something, keep it that way: a new page loads its data in the browser (see
`src/components/shell/loaded.tsx`), and anything added to the Worker stays a handful of `fetch`
calls, checked with `node scripts/cpu.mjs`. Do not run `scripts/e2e.mjs` against the live
address; it refuses unless `E2E_ALLOW_REMOTE=1` is set.

### After the first deploy

1. Supabase → Authentication → URL Configuration: set **Site URL** to the live address and add
   `https://<live address>/**` to **Redirect URLs**.
2. Check `https://<live address>/robots.txt` says `Disallow: /`. That covers the public tutor
   pages too: they are open to anyone with the address, but not offered to search engines.
3. Create your account on the live site and add a first student.

## How it is put together

- `src/app/(app)` holds the tutor's screens (Today, Schedule, Students, one student, Payments,
  Settings). Each is a `page.tsx` that is only a shell, and a `view.tsx` that loads the data in
  the browser and draws the page.
- `src/app/find` is the public search and `src/app/t` a tutor's public page, served for every
  `/t/<name>` address the same way as the private links below. They read with
  `src/lib/data/find.ts`: plain `fetch` to the two public database functions, so these pages do
  not carry the signed-in app. `src/lib/directory.ts` holds the rules the pages, the Worker and
  the tests share: addresses, the words a search looks for, and the checks on a request.
  `src/app/(app)/profile` and `src/app/(app)/requests` are the tutor's side
  (`src/lib/actions/directory.ts`, `src/lib/data/directory.ts`, `src/components/directory`).
- `src/app/s` is the student page and `src/app/p` the parent page. Cloudflare serves them for
  every `/s/<link>` and `/p/<link>` address (`public/_redirects`); the page reads the link from
  the address and asks the Worker for that family's data with the account's session
  (`src/lib/data/portal.ts`). Signed out, or not yet added, the page is the invite
  (`src/components/portal/invite.tsx`).
- `src/worker/index.ts` is the whole server side: the two family pages' data, files, student
  uploads, calendar feeds, requests from visitors and public photos. It holds the service-role
  key and checks, before every read, the tutor's session or the account that added the link. It is also where the two rules of the private links
  are kept: the columns a student link and a parent link may read are listed at the top.
- `src/lib/supabase/browser.ts` is the client that acts as the signed-in tutor, so row level
  security applies to everything a tutor does. `src/lib/session.ts` finds the signed-in tutor.
- `src/lib/actions` are the changes a tutor can make (they run in the browser).
  `src/lib/data/queries.ts` holds the reads.
- `src/lib/live.ts` has `refresh()`, which re-reads the page on screen after a change, and
  `redirect()`.
- `src/lib/ledger.ts` turns lessons and payments into a balance and decides which lessons are paid.
- Groups (`src/lib/actions/groups.ts`, `src/app/(app)/group`): a group lesson is stored as one
  lesson per student, sharing `group_session_id`, so the student page, the parent page, the
  balance and the calendar feeds treat it like any other lesson. The tutor's lists show it once
  (`src/lib/groups.ts`).
- `src/components/whiteboard` is the whiteboard: `geometry.ts` (the model, pages, hit testing,
  the eraser; unit-tested), `render.ts` (drawing a page on a canvas, export), `pdf.ts` (a small
  PDF writer, one picture per page; unit-tested), `store.ts` (boards in the browser's IndexedDB,
  and setting out boards from before pages on pages) and `board.tsx` (tools, pages, gestures,
  keyboard shortcuts).
- `public/_headers` sets the security headers of the static files.
- `PRODUCT.md` and `DESIGN.md` record what the product is for and how it should look.

## Things worth knowing

- Student links, parent links and calendar addresses are secrets. Anyone with the link can open
  it. A tutor can replace any of them at any time, which switches the old one off. A student's
  link never opens the money, and a parent's link never opens the files.
- The app does not send messages or take payments. It writes the message and records the money.
- A public profile is opt-in twice over: the tutor publishes it, and you approve the tutor once.
  What is public is written out in one place, the two functions at the end of
  `supabase/migrations/20261125000100_tutor_directory.sql`; nobody without an account can read
  any table. The account email, phone, rates, students, parents, lessons, files and payments are
  not in those functions.
- Requests have no CAPTCHA. A request must come from the site's own page and pass the form's
  checks (which also spot a form filled in by a program); one sender can send 3 an hour and 10 a
  day, and hold 2 unanswered with one tutor; a tutor takes 30 a day. "Spam" blocks that sender
  for that tutor. The sender is remembered as a keyed hash of their network address, never the
  address. Declined requests are deleted after 90 days, spam after 180.
- A tutor is not told by email about a new request: it shows on Today and under Requests.
- `/privacy` says who to write to about personal data. Put an address in `src/lib/site.ts`;
  until then it says to write to the tutor.
- One currency and one time zone per tutor.
- Whiteboards live in the browser they were drawn in. Clearing the browser's site data removes
  them; a board sent to a student is safe in their materials.
