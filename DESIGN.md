# Design

How TutorApp looks and why. The tokens live in `src/app/globals.css`; this file explains the rules
behind them. `PRODUCT.md` says what the product is for.

## The idea

A student's record is a library borrower's card. Each lesson is one stamped date in a column, and
the ink says what happened. The interface is a tool people work in, so the world only lends four
things: type, palette, density and one signature. Layout, navigation and controls stay standard.

Since 8 Dec 2026 the card is kept quiet ("premium and simple"): a light ground, white cards that
float on a soft shadow instead of sitting in outlines, bottle green in the details rather than in
big slabs, fewer stamps, more room. The ink is used sparingly, so where it appears it means
something.

What it refuses: a white dashboard of equal metric cards with one indigo accent; outlines around
everything; colour used as decoration.

## Logo

Two even rings that share a space: a tutor and a student, one to one. The space they share is
left open (`LogoMark` in `src/components/logo.tsx`, drawn with an even-odd fill). The owner chose
it on 9 Dec 2026 from six ideas and six versions of this one on the design canvas.

- Always one colour: bottle green (`--color-primary`) on light grounds, the ground colour on green.
  Never two inks: two overlapping discs in two colours read like a card network's logo.
- Beside "TutorApp" in Hanken Grotesk bold (`Wordmark`). The browser-tab icon
  (`src/app/icon.svg`) is the rings in the ground colour on a green rounded square.
- It replaced the earlier date-tile-with-a-tick mark.

## Colour

Light theme only. A tutor uses it at a desk in the evening and on a phone right after a lesson; a
parent glances at it on a phone in daylight.

| Token | Value | Job |
| --- | --- | --- |
| `--color-ground` | `oklch(0.978 0.005 165)` | Page background, a barely green white. Also the browser's bar colour (`#f5f9f7`) |
| `--color-surface` | `oklch(0.998 0.002 165)` | Cards, dialogs, menus |
| `--color-sunken`, `-2` | `oklch(0.948 0.01 165)`, `0.925` | The soft fill: secondary buttons, date tiles, segmented tracks, hover. `-2` is its hover |
| `--color-line`, `--color-line-strong` | `oklch(0.925 0.008 165)`, `oklch(0.84 0.015 165)` | Row hairlines; form field borders |
| `--color-ink`, `-2`, `-3` | `oklch(0.23 0.025 165)`, `0.45`, `0.53` | Text: primary, secondary, tertiary (all AA on ground and on cards) |
| `--color-rail` (+ `-hover`, `-active`, `-ink`, `-ink-2`) | `oklch(0.958 0.008 165)` | The sidebar: one step darker than the ground. The current page is a white chip |
| `--color-primary` | `oklch(0.36 0.075 165)` | Bottle green: primary buttons, the logo, the current page's icon, the tool in use |

Three inks, one job each. Never use them for decoration.

| Ink | Token | Means |
| --- | --- | --- |
| Green-black | `--color-done` `oklch(0.38 0.08 165)` | Done, paid |
| Stamp blue | `--color-upcoming` `oklch(0.44 0.14 262)` | Soon, credit, joining a lesson, focus ring (`--color-focus`) |
| Red | `--color-due` `oklch(0.5 0.19 30)` | Something went wrong: money due, and a missed lesson (`--color-warn` has the same values) |

A missed lesson was amber until 8 Dec 2026; the owner found the gold misleading, so it is red like
money due. The two still read apart: a missed lesson is a red date tile, money is a red amount or a
`DUE` tag. Each ink has a `-soft` fill and a `-line` border.

**Student colour.** Every student keeps one hue everywhere (dot, avatar, calendar block), set as
`--hue` from the wheel in `src/lib/hues.ts`: 62, 105, 195, 238, 290, 335. Reds are left out so red
only means something went wrong. Lightness and chroma are fixed in CSS (`.hue-dot`, `.hue-soft`,
`.hue-block`, `.hue-block-solid`) so every student has equal weight.

## Depth and surfaces

- **Cards, not outlines.** `.card` is white, 16px corners and `--shadow-card`: a half-pixel ring, a
  1px contact shadow and a soft 24px fall-off. Nothing in the app has a 1px border around a block
  of content any more; form fields keep theirs, because a field needs an edge to be found.
- **Section titles sit above their card**, on the ground (`Panel`), so a card holds only the work.
  Cards are never nested; a list inside a card that needs grouping gets a faint `bg-ground` tint.
- **Rows** in a card are split by `.sep`: a hairline that starts where the row's text starts, not
  at the card's edge. A row with a date tile or avatar sets `--sep-inset` (and `--sep-inset-sm` from
  640px) to its text column. `.sep-top` is the same line above a block.
- **Glass** (`.glass`) only where content really passes underneath: the phone's top bar and tab bar,
  and the whiteboard's floating toolbars (a lighter 12px blur there, over a canvas that redraws as
  you draw). Reduced transparency makes it solid; more contrast makes
  it solid and gives cards a visible edge.
- Shadows: `--shadow-card` (cards), `--shadow-raised` (the chip in a segmented control, the current
  page in the sidebar), `--shadow-pop` (menus, dialogs, toolbars).
- Radii: 6px tags, 10px controls and date tiles, 12px menus and inner blocks, 14px floating
  toolbars and the search field, 16px cards.

## Type

- **Hanken Grotesk** (`--font-sans`) for everything people read.
- **Sofia Sans Condensed** (`--font-stamp`), bold caps, only for date tiles and state tags.
- Five fixed sizes, no sizes in between, each with its own tracking: `text-meta` 13px (+0.01em),
  `text-body` 15px, `text-lead` 17px (−0.01em), `text-title` 21px (−0.015em), `text-display` 32px
  (−0.025em). Section titles are `text-lead` at weight 650.
- One exception: the figure at the head of the parent page (what is due, or the credit) is 44px,
  −0.035em. It is the one number that page exists for.
- Rows share one text size. Rank comes from weight, colour and order, not from size.
- Numbers in rows and amounts use `tabular-nums`. Inputs are 16px on phones so iOS does not zoom.

## The stamp (the signature)

- **Date tile** (`.date-stamp`, `DateStamp`): weekday, day, month in a 48×52px tile at the head of
  every lesson row. Upcoming: a calm soft-fill tile in ink, so a week of lessons does not shout.
  Done: solid green, stamped. Ended but not logged: a dashed outline, the only outline left, because
  it asks for something. Missed: a soft red tile. Cancelled: no tile, the day struck through.
- **State tags** (`.stamp`, `StatusStamp`, `MoneyStamp`, `Stamped`): condensed caps on a soft tint,
  no outline: `DUE €45.00`, `PAID`, `PART PAID`, `CREDIT`, `MISSED`, `CANCELLED`. On the public
  profile: `PUBLISHED` (green), `WAITING FOR APPROVAL` (blue), `NOT PUBLISHED` and `HIDDEN` (quiet).
  On a request: `NEW` (blue), `STUDENT` (green), `DECLINED` and `SPAM` (quiet), and `SENT` on the
  visitor's side.
- Where a tag only repeated a number in a heading (a student's header, a child's card on the parent
  page), the amount is plain semibold text in its ink instead: "Due €45.00" in red.
- A request's row starts with the date tile of the day it was sent, in the ink of its state.
  A declined request stays in the list, struck through, like a cancelled lesson.
- A cancelled or missed lesson restyles its row in place. Nothing disappears from the record.

## Layout

- Wide screens: a fixed 232px light sidebar with the wordmark, five destinations and the account at
  the foot. The current page is a white chip with its icon in green. Below `lg`: a frosted top bar
  and a frosted five-item tab bar; the current tab is green, the rest ink-3, no pill.
- Content sits in white cards on the ground, under their section titles. Cards sit side by side;
  they are never nested.
- On a phone, sections reorder by what needs doing first (next lesson, to log, coming up, owed).
- A student's tabs are a segmented control: a soft track with a white chip that slides to the tab
  in use.
- The pages without an account are single columns, 672px at most, on the light ground with no
  coloured band. Their top bar is the wordmark (`/find`, `/t/<name>`, `/privacy`) or "Lessons with
  <tutor>" (the student and parent pages), then the page's title below it with room to breathe.
  The student page leads with the next lesson and the materials and never shows money. The parent
  page leads with one figure, what is due, in red, then one card per child.
- `/find` leads with a large white search field and a green Search button; the filters are soft
  chips. The results are rows in one card, a tutor per row, with the courses the search found first.
  A tutor's page leads with how to write to them, then the facts as a ruled list, then the courses.
  Level, format, length and price are plain text in one line, never stamps or chips; no new ink.
- A tutor's picture is a square with the control radius, like the photo on a library card, so it
  is never read as a student's round colour dot. Without a picture it holds their initials.
- The whiteboard's page is white paper with a soft shadow on a light desk; its toolbars float as
  glass. The tool in use is solid green; settings such as the page's orientation are chosen in a
  soft fill.
- Narrow screens drop whole columns rather than squeezing them. Touch targets are at least 44px on
  phones.

## Components

- Buttons: `primary` (green), `secondary` (a soft fill, no outline), `ghost`, `danger`, and `join`
  (blue, only for joining a lesson that is about to start). Every button scales to 0.97 on press.
- Dialogs are centred on wide screens and bottom sheets on phones. Their actions stay in view.
- Menus grow from the button that opened them; no outline, a 12px corner and `--shadow-pop`.
- Selects, date and time fields are the platform's own controls.
- Empty states say what the area is for and offer the next step.

## Motion

State changes only, 130 to 280ms, ease-out. No page-load choreography, and nothing animates when
it was triggered from the keyboard.

- The one authored moment: when a lesson is logged or a balance clears, its stamp lands once
  (`.stamp-land`, 180ms; `.stamp-land-late` waits for the dialog to leave). The same landing marks
  a profile being published, a request becoming a student, and a visitor's request being sent.
- The segmented control's chip slides to the chosen tab (200ms ease-out); from the keyboard it
  moves without the slide.
- Dialog, backdrop and the delayed stamp share one clock: `--dialog-in`, `--dialog-out`,
  `--dialog-ease`.
- Only `scale`, `translate`, `opacity`, colour and shadow are animated, plus the width of the
  segmented control's chip (an empty layer; `scaleX` would stretch its corners). Reduced motion
  keeps opacity only. The whiteboard's tool shortcuts switch the green chip at once, with no fade.

## Voice

Plain and short. Controls name their action ("Record payment", "Send the link"). Errors say what
went wrong and what to do. No exclamation marks.
