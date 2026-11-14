import assert from "node:assert/strict";
import { test } from "node:test";
import { buildCalendar } from "@/lib/ics";
import { buildLedger } from "@/lib/ledger";
import { safeHttpUrl } from "@/lib/links";
import { formatMoney, lessonPrice, parseMoney } from "@/lib/money";
import { firstNames, inviteMessage, reminderMessage, studentInviteMessage, whatsappUrl } from "@/lib/share";
import {
  addDays,
  dayBounds,
  dayKey,
  fmtCountdown,
  fmtMinutes,
  timeKey,
  weekStart,
  weekdayIndex,
  zonedToUtc,
} from "@/lib/time";

const lesson = (id: string, iso: string, priceCents: number, extra = {}) => ({
  id,
  startsAt: new Date(iso),
  minutes: 60,
  status: "completed" as const,
  priceCents,
  charged: true,
  topic: null,
  ...extra,
});
const tx = (id: string, kind: "payment" | "charge", amountCents: number, occurredOn: string) => ({
  id,
  tutorId: "t",
  studentId: "s",
  kind,
  amountCents,
  occurredOn,
  method: null,
  note: null,
  createdAt: new Date(),
});

test("local time converts to the right instant, also across a clock change", () => {
  assert.equal(zonedToUtc("2026-11-16", "17:00", "Europe/Amsterdam").toISOString(), "2026-11-16T16:00:00.000Z");
  // Summer time starts on 29 March 2026: 17:00 stays 17:00 on the wall clock.
  assert.equal(zonedToUtc("2026-03-23", "17:00", "Europe/Amsterdam").toISOString(), "2026-03-23T16:00:00.000Z");
  assert.equal(zonedToUtc("2026-03-30", "17:00", "Europe/Amsterdam").toISOString(), "2026-03-30T15:00:00.000Z");
  assert.equal(zonedToUtc("2026-07-01", "09:30", "America/New_York").toISOString(), "2026-07-01T13:30:00.000Z");
});

test("an instant reads back as the same day and time in its zone", () => {
  const instant = zonedToUtc("2026-12-31", "23:30", "Asia/Tokyo");
  assert.equal(dayKey(instant, "Asia/Tokyo"), "2026-12-31");
  assert.equal(timeKey(instant, "Asia/Tokyo"), "23:30");
  assert.equal(dayKey(instant, "Europe/London"), "2026-12-31");
  assert.equal(timeKey(instant, "Europe/London"), "14:30");
});

test("calendar day maths", () => {
  assert.equal(addDays("2026-12-28", 7), "2027-01-04");
  assert.equal(addDays("2028-02-28", 1), "2028-02-29");
  assert.equal(weekdayIndex("2026-11-14"), 5); // Saturday
  assert.equal(weekStart("2026-11-14"), "2026-11-09");
  assert.equal(weekStart("2026-11-09"), "2026-11-09");
  const [start, end] = dayBounds("2026-03-29", "Europe/Amsterdam");
  assert.equal((end.getTime() - start.getTime()) / 3_600_000, 23); // the short day
});

test("labels", () => {
  assert.equal(fmtMinutes(45), "45 min");
  assert.equal(fmtMinutes(60), "1 h");
  assert.equal(fmtMinutes(90), "1 h 30 min");
  const start = new Date("2026-11-14T10:00:00Z");
  assert.equal(fmtCountdown(start, 60, new Date("2026-11-14T09:35:00Z")), "in 25 min");
  assert.equal(fmtCountdown(start, 60, new Date("2026-11-14T10:10:00Z")), "started 10 min ago");
  assert.equal(fmtCountdown(start, 60, new Date("2026-11-12T10:00:00Z")), null);
});

test("money parses and formats", () => {
  assert.equal(parseMoney("45"), 4500);
  assert.equal(parseMoney("45,5"), 4550);
  assert.equal(parseMoney(" 1 250.75 "), 125075);
  assert.equal(parseMoney("abc"), null);
  assert.equal(parseMoney("-5"), null);
  assert.equal(parseMoney("1.999"), null);
  assert.equal(lessonPrice(4500, 45), 3375);
  assert.equal(formatMoney(3375, "EUR"), "€33.75");
});

test("payments settle the oldest lessons first", () => {
  const ledger = buildLedger(
    [lesson("a", "2026-11-02T17:00:00Z", 4500), lesson("b", "2026-11-09T17:00:00Z", 4500), lesson("c", "2026-11-12T17:00:00Z", 4500)],
    [tx("p1", "payment", 6000, "2026-11-10")],
  );
  assert.equal(ledger.chargedCents, 13500);
  assert.equal(ledger.paidCents, 6000);
  assert.equal(ledger.balanceCents, 7500);
  assert.equal(ledger.lessonState.get("a"), "paid");
  assert.equal(ledger.lessonState.get("b"), "part");
  assert.equal(ledger.lessonState.get("c"), "due");
  assert.equal(ledger.unpaidLessons, 2);
});

test("unbilled lessons never reach the balance, and overpaying leaves credit", () => {
  const ledger = buildLedger(
    [
      lesson("a", "2026-11-02T17:00:00Z", 4500),
      lesson("cancelled", "2026-11-05T17:00:00Z", 4500, { status: "cancelled", charged: false }),
      lesson("future", "2026-12-05T17:00:00Z", 4500, { status: "scheduled", charged: false }),
      lesson("free", "2026-11-06T17:00:00Z", 0),
    ],
    [tx("p1", "payment", 10000, "2026-11-03"), tx("c1", "charge", 1850, "2026-11-04")],
  );
  assert.equal(ledger.chargedCents, 6350);
  assert.equal(ledger.balanceCents, -3650);
  assert.equal(ledger.unpaidLessons, 0);
  assert.equal(ledger.lessonState.has("cancelled"), false);
  assert.equal(ledger.lessonState.has("future"), false);
});

test("links are normalised and unsafe ones refused", () => {
  assert.equal(safeHttpUrl("meet.google.com/abc-defg-hij"), "https://meet.google.com/abc-defg-hij");
  assert.equal(safeHttpUrl(" https://zoom.us/j/123 "), "https://zoom.us/j/123");
  assert.equal(safeHttpUrl("javascript:alert(1)"), null);
  assert.equal(safeHttpUrl("data:text/html,hi"), null);
  assert.equal(safeHttpUrl("not a link"), null);
  assert.equal(safeHttpUrl(""), null);
});

test("messages and message links", () => {
  const text = reminderMessage({
    parentName: "Sofie Jansen",
    studentNames: ["Alex Jansen"],
    tutorName: "Maria Rossi",
    amount: "€90.00",
    unpaidLessons: 2,
    paymentNote: "Bank transfer to NL00",
    url: "https://example.test/p/abc",
  });
  assert.match(text, /^Hi Sofie,/);
  assert.match(text, /€90\.00 is outstanding for 2 lessons with Alex\./);

  // One parent, several children: one message names them all.
  assert.equal(firstNames(["Alex Jansen", "Mila Jansen"]), "Alex and Mila");
  assert.equal(firstNames(["Alex Jansen", "Mila Jansen", "Noa Jansen"]), "Alex, Mila and Noa");
  const both = reminderMessage({
    parentName: "Sofie Jansen",
    studentNames: ["Alex Jansen", "Mila Jansen"],
    tutorName: "Maria Rossi",
    amount: "€135.00",
    unpaidLessons: 3,
    url: "https://example.test/p/abc",
  });
  assert.match(both, /€135\.00 is outstanding for 3 lessons with Alex and Mila\./);
  assert.match(
    inviteMessage({ parentName: null, studentNames: ["Alex Jansen", "Mila Jansen"], tutorName: "Maria Rossi", url: "https://example.test/p/abc" }),
    /^Hi,\n\nHere is your page for Alex and Mila's lessons/,
  );
  // The student's invitation never mentions money.
  const toStudent = studentInviteMessage({ studentName: "Alex Jansen", tutorName: "Maria Rossi", url: "https://example.test/s/abc" });
  assert.match(toStudent, /^Hi Alex,/);
  assert.doesNotMatch(toStudent, /paid|due|balance/i);
  assert.equal(whatsappUrl("+31 6 1234 5678", "hi there").startsWith("https://wa.me/31612345678?text=hi%20there"), true);
  assert.equal(whatsappUrl(null, "x"), "https://wa.me/?text=x");
});

test("calendar feed is valid enough for calendar apps", () => {
  const ics = buildCalendar("Alex's lessons", [
    {
      uid: "1",
      start: new Date("2026-11-16T17:00:00Z"),
      minutes: 60,
      title: "Lesson; with, punctuation",
      description: "A very long description ".repeat(10),
      url: "https://meet.google.com/abc",
      updatedAt: new Date("2026-11-01T00:00:00Z"),
    },
    { uid: "2", start: new Date("2026-11-23T17:00:00Z"), minutes: 45, title: "Gone", cancelled: true, updatedAt: new Date() },
  ]);
  assert.match(ics, /^BEGIN:VCALENDAR\r\n/);
  assert.match(ics, /DTSTART:20261116T170000Z\r\nDTEND:20261116T180000Z/);
  assert.match(ics, /SUMMARY:Lesson\; with\\, punctuation/);
  assert.match(ics, /STATUS:CANCELLED/);
  for (const line of ics.split("\r\n")) assert.ok(Buffer.byteLength(line) <= 75, `line too long: ${line}`);
});
