# Product

<!-- impeccable:product-schema 1 -->

> Every fact below was inferred from the owner's written brief (14 Nov 2026). The owner was away
> and delegated all decisions, so nothing here was confirmed in an interview. Treat each section as
> a hypothesis to correct, not as an approved record.

## Platform

web

## Stack

delegated: Next.js 16 (App Router, TypeScript, Tailwind v4) hosted on Vercel; Neon for Postgres,
managed sign-in (Neon Auth) and private file storage. Chosen because it gives a real backend
(accounts, database, uploads) on the owner's personal accounts with no servers to run.

## Users

- **The tutor (primary).** A private tutor teaching a handful to a few dozen students online,
  usually one-to-one. They run the whole business alone: planning lessons, sharing worksheets,
  chasing homework, keeping parents informed and getting paid. They use the app between lessons,
  often on a phone, and right after a lesson to log what happened.
- **The student (secondary).** Wants the worksheets, notes and links from their tutor in one
  place, a way to hand work in, and the homework. They open their own private link and never see
  money.
- **The parent (secondary).** Wants to know what is owed and how to pay it, how the lessons are
  going, and how to reach the tutor. One parent may have several children with the same tutor and
  sees them on one page. Neither the student nor the parent creates an account.
- **The visitor (added 25 Nov 2026).** Someone looking for a tutor: a parent, or an adult learner.
  They search by the subject they want, read a tutor's public page and write to the tutor. They
  have no account and no link; they become a student and a parent only when the tutor adds them.

## Product Purpose

One place that holds everything a tutor, a student and a parent share: the materials, the lesson schedule and
history, and the money. Success is a tutor who no longer keeps a spreadsheet, a notes app and a chat
thread per student, and a parent who never has to ask "when is the next lesson?" or "how much do I
owe?".

## Positioning

Neither side needs to sign up, and each gets a page made for what they do. The student's link
opens their materials: everything shared, a way to upload work, the homework and the next lesson's
join link. The parent's link opens the money: one total for all their children, each child's
statement and lesson record, and a way to ask the tutor something. The tutor's routine work
(logging a lesson) is what keeps both pages up to date, so keeping parents informed costs no
extra effort.

## Operating Context

- Lessons happen on the tutor's own video tool (Zoom, Google Meet, Teams). The app stores the link
  and puts a Join button in front of both sides; it does not host video.
- Tutors talk to parents on WhatsApp and email. The app writes the message (lesson summary, payment
  reminder, page invitation) and hands it to those apps; it does not send messages itself.
- Payments happen outside the app (bank transfer, cash, Revolut and similar). The app records what
  was charged and what was received and shows the difference.
- Calendars: both sides can subscribe to a calendar feed so lessons appear in Google, Apple or
  Outlook calendars with their own reminders.

## Capabilities and Constraints

- Accounts: tutors sign up with email and password. Each student has a private, revocable link,
  and each parent has their own.
- Students: subject, hourly rate, default lesson length, meeting link, private notes.
- Parents: name, phone and email. One parent can have several students; their balances are shown
  and reminded together, while each student keeps their own statement.
- Materials: files (stored privately), links and notes per student, optionally tied to a lesson.
  Students can upload files back (homework).
- Lessons: one-off or weekly repeating; scheduled, completed, cancelled or missed. A completed
  lesson carries a summary the parent sees, homework both see, and private notes only the tutor
  sees.
- Money: per student, either per lesson (a completed or charged lesson adds a charge) or a fixed
  monthly fee added at the start of each month, with single lessons still chargeable on top. A
  recorded payment reduces the balance.
  Payments settle the oldest lessons first. Credit is supported (paying in advance).
- Public profile (owner's request, 25 Nov 2026): a tutor can publish a page with their courses
  (title, subject, level, one to one or group, length, price) so students can find them by
  subject. Opt-in: nothing is public until the tutor publishes and the owner has approved that
  tutor once; unpublishing hides everything. Visitors send a request that lands in the tutor's
  app; the tutor turns it into a student and a parent, declines it, or marks it as spam.
  Not in search engines yet. No email is sent about a request.
- One currency and one time zone per tutor.
- Not decided: one payment split across siblings, group lessons, taking card payments,
  sending email from the app, multiple tutors in one organisation, letting search engines list
  the public pages, reviews, booking a trial lesson from a public page.

## Brand Commitments

Working name "TutorApp" (the repository name). Logo: two even rings sharing a space, tutor and
student, chosen by the owner on 9 Dec 2026 (see DESIGN.md). No palette or voice has been set by the
owner.

## Evidence on Hand

None. No real tutors, students, testimonials or pricing exist yet. Any people or lessons shown in
the product before a tutor adds their own are sample data and must never be presented as real.

## Product Principles

1. **Logging a lesson is the only chore.** Everything the student and the parent see follows from
   it.
2. **Nobody has to ask.** Materials and homework for the student; balance, last lesson and next
   lesson for the parent: always one tap away.
3. **Money is stated plainly.** One number owed, with the lessons and payments that explain it.
4. **Nothing to learn.** A tutor should be able to use it the first evening without a manual.
5. **Private by default.** A student's files are visible only to the tutor and to whoever holds
   that student's link; the money only to the tutor and whoever holds the parent's link. The one
   public thing is a profile the tutor chose to publish, and it never includes their students.

## Accessibility & Inclusion

Students and parents of any age and device open their pages, often on a phone. Text must be readable without
zooming, every action reachable by keyboard and touch, and contrast at least WCAG AA.
