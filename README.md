# TutorApp

A workspace for private tutors who teach online, and a private page for each family.

- **Students**: contact details for the parent, your rate, lesson length and meeting link.
- **Lessons**: one-off or weekly. After a lesson you log what was covered and the homework.
- **Materials**: files, links and notes per student. Families can send files back.
- **Payments**: a logged lesson adds its price to the family's balance; a recorded payment clears
  the oldest lessons first. Reminders are written for you to send by WhatsApp or email.
- **Family page**: one private link per student showing the next lesson and its Join button, the
  lesson record, homework, shared files and the balance. No account needed.
- **Calendar feeds**: tutors and families can subscribe from Google, Apple or Outlook calendars.

## Stack

| Part | What |
| --- | --- |
| App | Next.js 16 (App Router, Cache Components), React 19, TypeScript, Tailwind CSS 4 |
| Database | Neon Postgres with Drizzle ORM (`src/lib/db`, migrations in `drizzle/`) |
| Sign-in | Neon Auth (managed Better Auth): email and password, Google, password reset by email code |
| Files | Neon Object Storage (private S3-compatible bucket, signed URLs) |
| Hosting | Vercel |

## Run it locally

```bash
cp .env.example .env.local   # then fill in the values
npm install
npm run db:migrate           # creates the tables on the database in DATABASE_URL
npm run dev                  # http://localhost:3000
```

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm run lint` / `npm run typecheck` | Static checks |
| `npm test` | Unit tests for time zones, money, the balance ledger, links and calendar feeds |
| `npm run db:generate` | Create a migration after editing `src/lib/db/schema.ts` |
| `npm run db:migrate` | Apply migrations (`ENV_FILE=.env.production.local npm run db:migrate` for production) |
| `node scripts/e2e.mjs` | Drives the real app in headless Chrome against a dev database |
| `node scripts/shots.mjs <dir> 1440x900 today=/today` | Saves screenshots |

## How it is put together

- `src/app/(app)` holds the tutor's screens (Today, Schedule, Students, Payments, Settings).
- `src/app/p/[token]` is the family page; `src/app/cal/[token]` serves calendar feeds.
- `src/lib/actions` are the server actions. Each one checks the signed-in tutor and only touches
  that tutor's rows.
- `src/lib/ledger.ts` turns lessons and payments into a balance and decides which lessons are paid.
- `src/proxy.ts` requires sign-in everywhere except the sign-in screens, family pages and feeds.
- `PRODUCT.md` and `DESIGN.md` record what the product is for and how it should look.

## Things worth knowing

- Family links and calendar addresses are secrets. Anyone with the link can open it. A tutor can
  replace a link at any time, which switches the old one off.
- The app does not send messages or take payments. It writes the message and records the money.
- One currency and one time zone per tutor.
