# Design

How TutorApp looks and why. The tokens live in `src/app/globals.css`; this file explains the rules
behind them. `PRODUCT.md` says what the product is for.

## The idea

A student's record is a library borrower's card. Each lesson is one stamped date in a column, and
the ink says what happened. The interface is a tool people work in, so the world only lends four
things: type, palette, density and one signature. Layout, navigation and controls stay standard.

What it refuses: a white dashboard of equal metric cards with one indigo accent.

## Colour

Light theme only. A tutor uses it at a desk in the evening and on a phone right after a lesson; a
parent glances at it on a phone in daylight.

| Token | Value | Job |
| --- | --- | --- |
| `--color-ground` | `oklch(0.972 0.008 165)` | Page background, a cool green-tinted white |
| `--color-surface` | `oklch(0.995 0.004 165)` | Work surfaces (panels, dialogs) |
| `--color-sunken` | `oklch(0.955 0.012 165)` | Hover fills, icon tiles, skeletons |
| `--color-line`, `--color-line-strong` | `oklch(0.905 0.014 165)`, `oklch(0.83 0.02 165)` | Hairlines; control borders |
| `--color-ink`, `-2`, `-3` | `oklch(0.24 0.035 165)`, `0.43`, `0.52` | Text: primary, secondary, tertiary (all AA on ground) |
| `--color-rail` (+ `-hover`, `-active`, `-ink`, `-ink-2`) | `oklch(0.29 0.055 165)` | The bottle-green rail and top bar |
| `--color-primary` | `oklch(0.36 0.075 165)` | Primary buttons |

Three inks, one job each. Never use them for decoration.

| Ink | Token | Means |
| --- | --- | --- |
| Green-black | `--color-done` `oklch(0.38 0.08 165)` | Done, paid |
| Stamp blue | `--color-upcoming` `oklch(0.44 0.14 262)` | Upcoming, credit, focus ring (`--color-focus`) |
| Vermilion | `--color-due` `oklch(0.5 0.19 30)` | Money due. Nothing else is ever red |

`--color-warn` (amber, `oklch(0.47 0.11 70)`) marks a missed lesson. Each ink has a `-soft` fill and
a `-line` border.

**Student colour.** Every student keeps one hue everywhere (dot, avatar, calendar block), set as
`--hue` from the wheel in `src/lib/hues.ts`: 62, 105, 195, 238, 290, 335. Reds are left out so red
only means money due. Lightness and chroma are fixed in CSS (`.hue-dot`, `.hue-soft`, `.hue-block`,
`.hue-block-solid`) so every student has equal weight.

## Type

- **Hanken Grotesk** (`--font-sans`) for everything people read.
- **Sofia Sans Condensed** (`--font-stamp`), bold caps, only for date stamps and state stamps.
- Five fixed sizes, no sizes in between: `text-meta` 13px, `text-body` 15px, `text-lead` 17px,
  `text-title` 21px, `text-display` 28px.
- Rows share one text size. Rank comes from weight, case and rule, not from size.
- Numbers in rows and amounts use `tabular-nums`. Inputs are 16px on phones so iOS does not zoom.

## The stamp (the signature)

- **Date stamp** (`.date-stamp`, `DateStamp`): weekday, day, month in a 52px block at the head of
  every lesson row. Blue outline: upcoming. Solid green: done. Dashed ink: ended but not logged.
  Amber: missed. Dashed grey: cancelled.
- **State stamp** (`.stamp`, `StatusStamp`, `MoneyStamp`, `Stamped`): `DUE €45.00`, `PAID`,
  `PART PAID`, `CREDIT`, `MISSED`, `CANCELLED`. On the public profile: `PUBLISHED` (green),
  `WAITING FOR APPROVAL` (blue), `NOT PUBLISHED` and `HIDDEN` (quiet). On a request: `NEW` (blue),
  `STUDENT` (green), `DECLINED` and `SPAM` (quiet), and `SENT` on the visitor's side.
- A request's row starts with the date stamp of the day it was sent, in the ink of its state.
  A declined request stays in the list, struck through, like a cancelled lesson.
- A cancelled or missed lesson restyles its row in place. Nothing disappears from the record.

## Layout

- Wide screens: a fixed 232px green rail with four destinations and the account at the foot.
  Below `lg`: a green top bar and a four-item tab bar.
- Content sits in white panels separated by hairlines on the tinted ground. Panels sit side by
  side; cards are never nested.
- On a phone, panels reorder by what needs doing first (next lesson, to log, coming up, owed).
- The two pages without an account are single columns, 672px at most. The student page leads with
  the upload and the materials shelf and never shows money. The parent page leads with one figure,
  what is due, in vermilion, then one panel per child.
- The public pages (`/find`, `/t/<name>`, `/privacy`) are built like those two: the green bar at
  the head, one column, 672px at most. `/find` leads with the search field on the green bar; the
  results are rows in one panel, a tutor per row, with the courses the search found first. A
  tutor's page leads with how to write to them, then the facts as a ruled list, then the courses.
  Level, format, length and price are plain text in one line, never stamps or chips; no new ink.
- A tutor's picture is a square with the control radius, like the photo on a library card, so it
  is never read as a student's round colour dot. Without a picture it holds their initials.
- Narrow screens drop whole columns rather than squeezing them.
- Radii: 4px stamps, 8px controls, 12px panels. Touch targets are at least 44px on phones.

## Components

- Buttons: `primary` (green), `secondary` (outlined), `ghost`, `danger`, and `join` (blue, only
  for joining a lesson that is about to start). Every button scales to 0.97 on press.
- Dialogs are centred on wide screens and bottom sheets on phones. Their actions stay in view.
- Menus grow from the button that opened them.
- Selects, date and time fields are the platform's own controls.
- Empty states say what the area is for and offer the next step.

## Motion

State changes only, 130 to 280ms, ease-out. No page-load choreography, and nothing animates when
it was triggered from the keyboard.

- The one authored moment: when a lesson is logged or a balance clears, its stamp lands once
  (`.stamp-land`, 180ms; `.stamp-land-late` waits for the dialog to leave). The same landing marks
  a profile being published, a request becoming a student, and a visitor's request being sent.
- Dialog, backdrop and the delayed stamp share one clock: `--dialog-in`, `--dialog-out`,
  `--dialog-ease`.
- Only `scale`, `translate`, `opacity` and colour are animated. Reduced motion keeps opacity only.

## Voice

Plain and short. Controls name their action ("Record payment", "Send the link"). Errors say what
went wrong and what to do. No exclamation marks.
