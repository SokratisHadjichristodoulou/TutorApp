---
version: 1
slug: "src-app"
primary_target: "src/app"
related_targets: []
---

# Surface brief: TutorApp product UI (tutor workspace and family page)

Scope: every authenticated tutor screen under `src/app/(app)` and the public family page under
`src/app/p/[token]`. Visitor mode: Operate.

Audience and job: a solo tutor between lessons (laptop in the evening, phone straight after a
lesson) who needs to see what is next, log what just happened and know who owes what; a parent on a
phone who wants the next lesson, the last summary and the balance without asking.

Primary tasks: join the next lesson, log a finished lesson, add a lesson, share a file, record a
payment, send a reminder. Proof and content: the tutor's own data only. Sample people are labelled
as sample data.

Chosen without the owner present (they delegated every decision). The six challengers dealt by the
roll were all declined on audience identification; what each donated is listed under OWN-WORLD.

Unresolved: product name and logo, dark theme, sibling/family grouping.

## Direction contract

THESIS: A student's record is a library borrower's card. Each lesson is one stamped date in a
column, and the ink says what happened. It refuses the category default of a white dashboard of
equal metric cards with one indigo accent.

OWN-WORLD (quieted 8 Dec 2026, "premium and simple"): a light sidebar one step darker than a barely
green ground; white cards on a soft shadow instead of outlines, section titles above them, inset
row hairlines; bottle green only in the details (logo, primary button, current page). Three inks with
jobs: green-black for done, stamp blue for upcoming, red for what went wrong (money due, a missed
lesson). Hanken Grotesk for all UI (changed during the build from Atkinson
Hyperlegible Next, whose slashed zeros made every time and price noisy); Sofia Sans Condensed caps
only for date stamps and state stamps. Each student keeps one spine-dot hue everywhere; reds are
excluded from that wheel so red only ever means something went wrong.
- Raise from the split-flap board: columns never move; a cancelled or missed lesson restyles its row
  in place.
- Raise from the ticket wallet: nothing disappears, it cancels. Cancelled lessons stay in the log,
  struck.
- Raise from the tab-board manual: one hue per student at full strength, never decorative.
- Raise from the timetable rack: rows share one text size; rank is weight, case and rule.
- Raise from the event catalog: narrow screens drop whole columns, never squeeze them.
- Raise from the bitmap specimen: a short fixed type scale, no in-between sizes.

STORY: The tutor sees at a glance what is next, what still needs logging and what is owed, then acts
in one step. The parent understands the same record without an account.

FIRST VIEWPORT: 1440 wide. Left: 232px light sidebar with wordmark, four destinations, account at the
foot. Main: date heading with "New lesson" at right. Left column: next lesson (student, date stamp,
countdown, Join) above the next seven days as a stamped date column. Right column: the "to log"
queue above "owed to you" with one total and per-student amounts with Remind.

FORM: library date-due slip and borrower's card, position 5 of 7 on the grounded list.
seed:7f3210465fe37aac. Signature interaction: marking a lesson done or a balance paid lands a stamp
(scale and ink settle, about 200ms, once). Motion grammar: state changes only, 150 to 220ms ease-out.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
