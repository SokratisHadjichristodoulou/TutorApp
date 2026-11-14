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
- **The family (secondary).** A parent, and often the student, who wants to know three things
  without asking: when the next lesson is, how the last one went, and what is owed. They open a
  private link the tutor sent them. They never create an account.

## Product Purpose

One place that holds everything a tutor and a family share: the materials, the lesson schedule and
history, and the money. Success is a tutor who no longer keeps a spreadsheet, a notes app and a chat
thread per student, and a parent who never has to ask "when is the next lesson?" or "how much do I
owe?".

## Positioning

The family side needs no sign-up. Each student has one private link that always shows the current
state: next lesson and its join link, what was covered, homework, shared files and the balance.
The tutor's routine work (logging a lesson) is what keeps the parent's page up to date, so
keeping parents informed costs no extra effort.

## Operating Context

- Lessons happen on the tutor's own video tool (Zoom, Google Meet, Teams). The app stores the link
  and puts a Join button in front of both sides; it does not host video.
- Tutors talk to parents on WhatsApp and email. The app writes the message (lesson summary, payment
  reminder, portal invite) and hands it to those apps; it does not send messages itself.
- Payments happen outside the app (bank transfer, cash, Revolut and similar). The app records what
  was charged and what was received and shows the difference.
- Calendars: both sides can subscribe to a calendar feed so lessons appear in Google, Apple or
  Outlook calendars with their own reminders.

## Capabilities and Constraints

- Accounts: tutors sign up with email and password or Google. Families use a private, revocable
  link per student.
- Students: contact details for the parent, subject, hourly rate, default lesson length, meeting
  link, private notes.
- Materials: files (stored privately), links and notes per student, optionally tied to a lesson.
  Families can upload files back (homework).
- Lessons: one-off or weekly repeating; scheduled, completed, cancelled or missed. A completed
  lesson carries a summary and homework that the family sees, and private notes only the tutor sees.
- Money: a completed (or charged) lesson adds a charge; a recorded payment reduces the balance.
  Payments settle the oldest lessons first. Credit is supported (paying in advance).
- One currency and one time zone per tutor.
- Not decided: grouping siblings under one family balance, group lessons, taking card payments,
  sending email from the app, multiple tutors in one organisation.

## Brand Commitments

Working name "TutorApp" (the repository name). No logo, palette or voice has been set by the owner.

## Evidence on Hand

None. No real tutors, students, testimonials or pricing exist yet. Any people or lessons shown in
the product before a tutor adds their own are sample data and must never be presented as real.

## Product Principles

1. **Logging a lesson is the only chore.** Everything the family sees follows from it.
2. **The family never has to ask.** Next lesson, last lesson, homework, balance: always one tap away.
3. **Money is stated plainly.** One number owed, with the lessons and payments that explain it.
4. **Nothing to learn.** A tutor should be able to use it the first evening without a manual.
5. **Private by default.** A student's files and history are visible only to the tutor and to
   whoever holds that student's link.

## Accessibility & Inclusion

Parents of any age and device open the family page, often on a phone. Text must be readable without
zooming, every action reachable by keyboard and touch, and contrast at least WCAG AA.
