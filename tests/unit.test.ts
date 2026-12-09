import assert from "node:assert/strict";
import { test } from "node:test";
import { buildCalendar } from "@/lib/ics";
import { buildLedger } from "@/lib/ledger";
import { safeHttpUrl } from "@/lib/links";
import { formatMoney, lessonPrice, parseMoney } from "@/lib/money";
import { firstNames, inviteMessage, owedFor, reminderMessage, studentInviteMessage, whatsappUrl } from "@/lib/share";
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
import {
  aboutPivot,
  densify,
  duplicate,
  erase,
  PAGE,
  hits,
  isMouseWheel,
  itemAt,
  makeStroke,
  pageRects,
  pageSize,
  pagesFromItems,
  snapAngle,
  sweep,
  toLocal,
  toWorld,
  touchesBox,
  worldBox,
} from "@/components/whiteboard/geometry";
import { A4, buildPdf } from "@/components/whiteboard/pdf";
import { upgradeBoard } from "@/components/whiteboard/store";
import { combineSessions, leastUsedHue, sessionStatus } from "@/lib/groups";
import { ACCOUNT_KINDS, homeOf, inviteNext, readKind } from "@/lib/accounts";
import { summarizeHome, summarizeStudentHome } from "@/lib/home";
import type { HomeParentPage, HomeStudentPage } from "@/lib/data/portal";
import { groupLessonMessage } from "@/lib/share";
import { fileIntoLessons } from "@/lib/shelf";
import {
  ENQUIRY_FIELDS,
  FAMILY,
  MEMBER_REQUESTS,
  PARENT_HOME,
  PARENT_PAGE,
  STUDENT_HOME,
  STUDENT_PAGE,
  accessToken,
  handle,
  keyBelongsTo,
  newStorageKey,
  oncePerGroupLesson,
  senderKey,
} from "@/worker/index";
import { courseFacts, fromPrice, whereWords } from "@/components/directory/facts";
import { findTutors, readSearch, searchHref, tutorPage } from "@/lib/data/find";
import { checkEnquiry, isSlug, photoUrl, searchTerms, senderBucket, slugify } from "@/lib/directory";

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

test("a monthly fee is one charge, and an extra lesson can still be charged on top", () => {
  const ledger = buildLedger(
    [
      // Covered by the fee: logged, not charged.
      lesson("covered", "2026-11-03T17:00:00Z", 4500, { charged: false }),
      // An extra lesson the tutor chose to charge.
      lesson("extra", "2026-11-10T17:00:00Z", 4500),
    ],
    [
      { ...tx("oct", "charge", 16000, "2026-10-01"), note: "Monthly fee", period: "2026-10-01" },
      { ...tx("nov", "charge", 16000, "2026-11-01"), note: "Monthly fee", period: "2026-11-01" },
      tx("p1", "payment", 16000, "2026-10-05"),
    ],
  );
  assert.equal(ledger.chargedCents, 36500);
  assert.equal(ledger.balanceCents, 20500);
  assert.equal(ledger.unpaidMonths, 1);
  assert.equal(ledger.unpaidLessons, 1);
  assert.equal(ledger.lessonState.has("covered"), false);
  assert.equal(owedFor(ledger.unpaidLessons, ledger.unpaidMonths), "1 month and 1 lesson");
  assert.equal(owedFor(0, 2), "2 months");
  assert.equal(owedFor(0, 0), "");
  assert.match(
    reminderMessage({
      parentName: "Sofie Jansen",
      studentNames: ["Alex Jansen"],
      tutorName: "Maria Rossi",
      amount: "€205.00",
      unpaidLessons: 1,
      unpaidMonths: 1,
      url: "https://example.test/p/abc",
    }),
    /€205\.00 is outstanding for 1 month and 1 lesson with Alex\./,
  );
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

/* ------------------------------------------------------------------------------------------ */
/* The Worker: what each secret link may read                                                   */
/* ------------------------------------------------------------------------------------------ */

const env = {
  ASSETS: { fetch: async () => new Response("asset") },
  NEXT_PUBLIC_SUPABASE_URL: "https://db.example",
  SUPABASE_SERVICE_ROLE_KEY: "service-key",
};
const STUDENT_TOKEN = "s".repeat(32);
const PARENT_TOKEN = "p".repeat(32);
const STUDENT_ID = "11111111-1111-4111-8111-111111111111";
const TUTOR_ID = "22222222-2222-4222-8222-222222222222";
const GROUP_ID = "44444444-4444-4444-8444-444444444444";

/** A stand-in for Supabase that answers every read with rows carrying every column. */
const ACCOUNT_ID = "55555555-5555-4555-8555-555555555555";
const PARENT_ID = "33333333-3333-4333-8333-333333333333";

/**
 * Supabase, faked: every table answers one row, with only the columns asked for. `user` signs a
 * request in (any bearer token) as that account; `linkToken` is the link a parent's or student's
 * account added the page with; `archived` archives the student. `sent` keeps the body of every write.
 */
async function withFakeSupabase<T>(
  run: () => Promise<T>,
  options: {
    user?: { id: string; kind: string };
    linkToken?: string;
    archived?: boolean;
    requestStatus?: string;
    unlisted?: boolean;
    /** The account that holds the student and parent links: this one unless said. */
    linkAccount?: string;
    /** A family link row; none unless given. */
    family?: Record<string, unknown>;
  } = {},
): Promise<{ result: T; asked: string[]; sent: string[] }> {
  const asked: string[] = [];
  const sent: string[] = [];
  const everything = {
    accounts: { user_id: options.user?.id, kind: options.user?.kind },
    parent_links: {
      account_id: options.linkAccount ?? ACCOUNT_ID,
      parent_id: PARENT_ID,
      token: options.linkToken ?? PARENT_TOKEN,
      parents: { id: PARENT_ID, tutor_id: TUTOR_ID, portal_token: PARENT_TOKEN },
    },
    student_links: {
      account_id: options.linkAccount ?? ACCOUNT_ID,
      student_id: STUDENT_ID,
      token: options.linkToken ?? STUDENT_TOKEN,
      students: { id: STUDENT_ID, tutor_id: TUTOR_ID, student_token: STUDENT_TOKEN, archived_at: options.archived ? "2026-12-01T10:00:00Z" : null, rate_cents: 4500, notes: "PRIVATE" },
    },
    students: { id: STUDENT_ID, tutor_id: TUTOR_ID, parent_id: "pp", name: "Alex Jansen", subject: "Maths", hue: 1, rate_cents: 4500, notes: "PRIVATE", meeting_url: null, student_token: STUDENT_TOKEN, archived_at: options.archived ? "2026-12-01T10:00:00Z" : null },
    parents: { id: PARENT_ID, tutor_id: TUTOR_ID, portal_token: PARENT_TOKEN },
    tutors: { user_id: TUTOR_ID, name: "Maria Rossi", email: "m@example.com", phone: null, timezone: "Europe/Lisbon", currency: "EUR", rate_cents: 4500, payment_note: "IBAN", meeting_url: null, calendar_token: "c".repeat(32) },
    lessons: { id: "l1", student_id: STUDENT_ID, starts_at: "2026-11-16T17:00:00Z", minutes: 60, status: "completed", topic: "Quadratics", summary: "Went well", homework: "Ex. 4", private_notes: "PRIVATE", price_cents: 4500, charged: true, meeting_url: null, updated_at: "2026-11-16T18:00:00Z", group_id: "g1", group_session_id: "gs1", groups: { name: "GCSE Maths", price_cents: 4500, meeting_url: "https://meet.example/PRIVATE" } },
    group_members: { group_id: GROUP_ID, student_id: STUDENT_ID, tutor_id: TUTOR_ID, groups: { id: GROUP_ID, name: "GCSE Maths", subject: "Maths", meeting_url: "https://meet.example/group", price_cents: 4500, hue: 3, tutor_id: TUTOR_ID } },
    materials: { id: "m1", kind: "file", title: "Worksheet", storage_key: "t/x/s/y/z/w.pdf", file_name: "w.pdf", from_family: false, shared: true, created_at: "2026-11-10T10:00:00Z", set_id: "set1", material_sets: { id: "set1", title: "Lesson 3", description: "Fractions", tutor_id: TUTOR_ID, student_id: STUDENT_ID } },
    transactions: { id: "t1", student_id: STUDENT_ID, kind: "payment", amount_cents: 4500, occurred_on: "2026-11-12", method: "Bank", note: null, created_at: "2026-11-12T10:00:00Z" },
    enquiries: { id: "e1", tutor_id: TUTOR_ID, account_id: ACCOUNT_ID, account_kind: options.user?.kind, course_title: "GCSE Maths", from_name: "Sofie Jansen", email: "sofie@example.com", phone: "+357 99 123456", message: "PRIVATE: my son struggles with algebra", sender_key: "k".repeat(32), for_whom: "child", student_name: "Sam", status: options.requestStatus ?? "new", student_id: null, created_at: "2026-12-08T10:00:00Z", answered_at: null },
    tutor_profiles: { tutor_id: TUTOR_ID, display_name: "Maria R.", slug: "maria-rossi", headline: "Maths", published: !options.unlisted, approved_at: "2026-11-01T00:00:00Z", photo_key: null },
    family_links: options.family ?? null,
  };
  const real = globalThis.fetch;
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input));
    asked.push(url.pathname + url.search);
    if (init?.method && init.method !== "GET" && init.method !== "HEAD") sent.push(`${init.method} ${url.pathname} ${String(init.body ?? "")}`);
    if (url.pathname.endsWith("/auth/v1/user")) {
      return options.user ? new Response(JSON.stringify({ id: options.user.id })) : new Response("{}", { status: 401 });
    }
    const table = url.pathname.split("/").pop() as keyof typeof everything;
    if (table === "family_links" && !options.family) return new Response("[]");
    // Who holds a link is what decides access, so on the link tables the filters are kept to.
    if (table === "student_links" || table === "parent_links") {
      const row = everything[table] as Record<string, unknown>;
      for (const [column, filter] of url.searchParams) {
        if (!(column in row)) continue;
        const [op, ...rest] = filter.split(".");
        const value = rest.join(".");
        const kept = op === "eq" ? String(row[column]) === value : op === "neq" ? String(row[column]) !== value : true;
        if (!kept) return new Response("[]", { headers: { "content-range": "*/0" } });
      }
    }
    // Like the real API: only the columns that were asked for come back, and of an embedded
    // table like groups(name) only its columns that were asked for.
    // Split on the commas between columns, not those inside an embedded table's brackets.
    const columns: string[] = (url.searchParams.get("select") ?? "").match(/[^,(]+(\([^)]*\))?/g) ?? [];
    const row = Object.fromEntries(
      Object.entries((everything[table] ?? {}) as Record<string, unknown>).flatMap(([k, v]): [string, unknown][] => {
        if (columns.includes(k)) return [[k, v]];
        const embed = columns.find((c) => c.startsWith(`${k}(`));
        if (!embed || !v || typeof v !== "object") return [];
        const inner = embed.slice(k.length + 1, -1).split(",");
        return [[k, Object.fromEntries(Object.entries(v).filter(([sk]) => inner.includes(sk)))]];
      }),
    );
    return new Response(JSON.stringify([row]), { headers: { "content-range": "0-0/1" } });
  }) as typeof fetch;
  try {
    return { result: await run(), asked, sent };
  } finally {
    globalThis.fetch = real;
  }
}

/** A request from someone signed in: the fake answers for whichever account `user` says. */
const signedIn = (path: string, init: RequestInit = {}) =>
  new Request(`https://app.example${path}`, { ...init, headers: { Authorization: "Bearer x", ...init.headers } });

test("worker: a student link never reads or returns money, or private notes", async () => {
  const { result, asked } = await withFakeSupabase(() => handle(signedIn(`/api/s/${STUDENT_TOKEN}`), env), {
    user: { id: ACCOUNT_ID, kind: "student" },
  });
  const body = await result.text();
  assert.equal(result.status, 200);
  assert.match(body, /Worksheet/);
  assert.match(body, /"material_sets":\{"id":"set1","title":"Lesson 3","description":"Fractions"\}/);
  assert.match(body, /Ex\. 4/);
  // A group lesson brings the group's name, and nothing else of the group.
  assert.match(body, /"groups":\{"name":"GCSE Maths"\}/);
  // The group's materials are read only for the groups the student is in.
  assert.ok(asked.some((q) => q.startsWith(`/rest/v1/materials?group_id=in.(${GROUP_ID})&shared=is.true`)), "group materials not read");
  assert.match(body, /"groupMaterials":\[\{"id":"m1"/);
  // The groups the student is in: name, course and link; never the price or the colour.
  assert.match(body, new RegExp(`"groups":\\[\\{"groups":\\{"id":"${GROUP_ID}","name":"GCSE Maths","subject":"Maths","meeting_url":"https://meet\\.example/group"\\}\\}\\]`));
  for (const text of [...asked, body]) {
    assert.doesNotMatch(text, /price_cents|rate_cents|amount_cents|currency|payment_note|transactions|private_notes|PRIVATE|IBAN|4500/);
    assert.doesNotMatch(text, /[(,=]notes\b/);
  }
  for (const select of Object.values(STUDENT_PAGE)) assert.doesNotMatch(select, /cents|currency|payment|notes/);
});

test("worker: a parent link never reads or returns files, or private notes", async () => {
  const { result, asked } = await withFakeSupabase(() => handle(signedIn(`/api/p/${PARENT_TOKEN}`), env), {
    user: { id: ACCOUNT_ID, kind: "parent" },
  });
  const body = await result.text();
  assert.equal(result.status, 200);
  assert.match(body, /"price_cents":4500/);
  assert.match(body, /"amount_cents":4500/);
  assert.match(body, /"groups":\{"name":"GCSE Maths"\}/);
  for (const text of [...asked, body]) {
    assert.doesNotMatch(text, /materials|storage|file_name|private_notes|PRIVATE|Worksheet/);
    assert.doesNotMatch(text, /[(,=]notes\b/);
  }
  for (const select of Object.values(PARENT_PAGE)) assert.doesNotMatch(select, /storage|file|notes|url/);
});

test("worker: a link that is not a token reads nothing", async () => {
  for (const path of ["/api/s/short", "/api/p/has.dots.in.it.aaaaaaaaaaaaaaaa", `/api/s/${"x".repeat(80)}`, "/cal/nope.ics"]) {
    const { result, asked } = await withFakeSupabase(() => handle(new Request(`https://app.example${path}`), env));
    assert.equal(result.status, 404, path);
    assert.deepEqual(asked, [], path);
  }
});

test("worker: tutor endpoints refuse a request without a session, and writes from another site", async () => {
  const signedOut = await withFakeSupabase(() =>
    handle(new Request("https://app.example/api/uploads", { method: "POST", body: "{}" }), env),
  );
  assert.equal(signedOut.result.status, 401);
  assert.deepEqual(signedOut.asked, []);

  const file = await withFakeSupabase(() => handle(new Request(`https://app.example/files/${STUDENT_ID}`), env));
  assert.equal(file.result.status, 302);
  assert.equal(file.result.headers.get("location"), "/auth/sign-in");

  const foreign = await withFakeSupabase(() =>
    handle(
      new Request("https://app.example/api/uploads", {
        method: "POST",
        headers: { origin: "https://evil.example", authorization: "Bearer abc" },
        body: "{}",
      }),
      env,
    ),
  );
  assert.equal(foreign.result.status, 404);
  assert.deepEqual(foreign.asked, []);
});

test("worker: reads the session from the Authorization header or the Supabase cookie", () => {
  const session = JSON.stringify({ access_token: "tok-é", refresh_token: "r" });
  const encoded = "base64-" + Buffer.from(session).toString("base64url");
  const request = (headers: Record<string, string>) => new Request("https://app.example/files/x", { headers });
  assert.equal(accessToken(request({ authorization: "Bearer abc" })), "abc");
  assert.equal(accessToken(request({ cookie: `other=1; sb-abcdefgh-auth-token=${encoded}` })), "tok-é");
  const half = Math.floor(encoded.length / 2);
  assert.equal(
    accessToken(request({ cookie: `sb-abcdefgh-auth-token.1=${encoded.slice(half)}; sb-abcdefgh-auth-token.0=${encoded.slice(0, half)}` })),
    "tok-é",
  );
  assert.equal(accessToken(request({ cookie: "sb-abcdefgh-auth-token=base64-not-json" })), null);
  assert.equal(accessToken(request({})), null);
});

test("worker: a storage key only belongs to its own tutor and student", () => {
  const key = newStorageKey(TUTOR_ID, STUDENT_ID, "Hausaufgabe (März).pdf");
  assert.match(key, new RegExp(`^t/${TUTOR_ID}/s/${STUDENT_ID}/[0-9a-f-]{36}/Hausaufgabe_Ma_rz_.pdf$`));
  assert.equal(keyBelongsTo(key, TUTOR_ID, STUDENT_ID), true);
  assert.equal(keyBelongsTo(key, TUTOR_ID), true);
  assert.equal(keyBelongsTo(key, STUDENT_ID, STUDENT_ID), false);
  assert.equal(keyBelongsTo(`t/${TUTOR_ID}/s/${STUDENT_ID}/../../other`, TUTOR_ID, STUDENT_ID), false);
  assert.equal(keyBelongsTo(`t/${TUTOR_ID}/s/x/a","b`, TUTOR_ID), false);

  // A group's files sit under the group, and belong to no student.
  const groupKey = newStorageKey(TUTOR_ID, { groupId: GROUP_ID }, "Worksheet 1.pdf");
  assert.match(groupKey, new RegExp(`^t/${TUTOR_ID}/g/${GROUP_ID}/[0-9a-f-]{36}/Worksheet_1.pdf$`));
  assert.equal(keyBelongsTo(groupKey, TUTOR_ID, { groupId: GROUP_ID }), true);
  assert.equal(keyBelongsTo(groupKey, TUTOR_ID), true);
  assert.equal(keyBelongsTo(groupKey, TUTOR_ID, STUDENT_ID), false);
  assert.equal(keyBelongsTo(key, TUTOR_ID, { groupId: GROUP_ID }), false);
  assert.equal(keyBelongsTo(groupKey, STUDENT_ID), false);
});

test("worker: a group's file opens only for a student who is in the group now", async () => {
  const opens = async (member: boolean) => {
    const asked: string[] = [];
    const real = globalThis.fetch;
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const url = new URL(String(input));
      asked.push(url.pathname + url.search);
      const json = (body: unknown) => new Response(JSON.stringify(body));
      if (url.pathname.endsWith("/auth/v1/user")) return json({ id: ACCOUNT_ID });
      if (url.pathname.endsWith("/student_links")) return json([{ student_id: STUDENT_ID }]);
      if (url.pathname.endsWith("/students")) return json([{ id: STUDENT_ID, tutor_id: TUTOR_ID, archived_at: null }]);
      if (url.pathname.endsWith("/materials"))
        return json([{ storage_key: `t/${TUTOR_ID}/g/${GROUP_ID}/x/w.pdf`, file_name: "w.pdf", title: "W", mime_type: "application/pdf", student_id: null, group_id: GROUP_ID }]);
      if (url.pathname.endsWith("/group_members")) return json(member ? [{ group_id: GROUP_ID }] : []);
      if (url.pathname.includes("/storage/v1/object/sign/")) return json({ signedURL: "/object/sign/materials/w.pdf?token=t" });
      return new Response("[]");
    }) as typeof fetch;
    try {
      const response = await handle(signedIn(`/s/${STUDENT_TOKEN}/files/${STUDENT_ID}`), env);
      return { status: response.status, asked };
    } finally {
      globalThis.fetch = real;
    }
  };
  const inGroup = await opens(true);
  assert.equal(inGroup.status, 302);
  assert.ok(inGroup.asked.some((q) => q.includes(`group_members?group_id=eq.${GROUP_ID}&student_id=eq.${STUDENT_ID}`)));
  // Scoped to the tutor of the student's link, and only to shared files.
  assert.ok(inGroup.asked.some((q) => q.includes(`materials?id=eq.${STUDENT_ID}&tutor_id=eq.${TUTOR_ID}&shared=is.true`)));
  const outside = await opens(false);
  assert.equal(outside.status, 404);
  assert.ok(!outside.asked.some((q) => q.includes("/storage/")), "a file was signed for a student outside the group");
});

/* ------------------------------------------------------------------------------------------ */
/* Whiteboard geometry                                                                          */
/* ------------------------------------------------------------------------------------------ */

test("shelf: a lesson holds its files by name and sits where its newest file is", () => {
  const item = (id: string, title: string, at: number, setId: string | null = null) => ({ id, title, at, setId });
  const entries = fileIntoLessons(
    [
      item("a", "Homework back", 50),
      item("p10", "Board - page 10 of 10", 40, "L1"),
      item("p2", "Board - page 2 of 10", 41, "L1"),
      item("p1", "Board - page 1 of 10", 39, "L1"),
      item("old", "Old worksheet", 10),
      item("lost", "In a lesson that is not on this shelf", 30, "gone"),
    ],
    [
      { id: "L1", at: 35 },
      { id: "empty", at: 45 },
    ],
  );
  assert.deepEqual(
    entries.map((e) => (e.kind === "lesson" ? `${e.lesson.id}:${e.items.map((i) => i.id).join(",")}` : e.item.id)),
    ["a", "empty:", "L1:p1,p2,p10", "lost", "old"],
  );
  const l1 = entries.find((e) => e.kind === "lesson" && e.lesson.id === "L1");
  assert.equal(l1?.kind === "lesson" ? l1.newest?.id : null, "p2");
});

test("whiteboard: placing, turning and scaling an item round-trips", () => {
  const item = { x: 10, y: -4, r: 0.7, s: 2.5 };
  const p = { x: 3, y: 8 };
  const back = toLocal(toWorld(p, item), item);
  assert.ok(Math.abs(back.x - p.x) < 1e-9 && Math.abs(back.y - p.y) < 1e-9);

  // A quarter turn about (0, 0) carries an item at (10, 0) to (0, 10), and doubles it.
  const turned = aboutPivot({ x: 10, y: 0, r: 0, s: 1 }, { x: 0, y: 0 }, Math.PI / 2, 2);
  assert.ok(Math.abs(turned.x) < 1e-9);
  assert.ok(Math.abs(turned.y - 20) < 1e-9);
  assert.ok(Math.abs(turned.r - Math.PI / 2) < 1e-9);
  assert.equal(turned.s, 2);
  assert.ok(Math.abs(snapAngle(0.27) - Math.PI / 12) < 1e-9);
});

test("whiteboard: ink is hit where it is drawn, pictures anywhere inside", () => {
  const line = makeStroke([0, 0, 100, 0], "#000", 4, "line");
  assert.equal(line.kind, "line");
  assert.equal(hits(line, { x: 50, y: 1 }, 2), true);
  assert.equal(hits(line, { x: 50, y: 20 }, 2), false);
  const picture = { id: "p", kind: "image" as const, imageId: "i", w: 100, h: 50, x: 0, y: 0, r: Math.PI / 2, s: 1, color: "" };
  // Turned a quarter, it is 50 wide and 100 tall.
  assert.equal(hits(picture, { x: 0, y: 45 }, 0), true);
  assert.equal(hits(picture, { x: 45, y: 0 }, 0), false);
  assert.deepEqual(
    [Math.round(worldBox(picture).minX), Math.round(worldBox(picture).maxY)],
    [-25, 50],
  );
  assert.equal(itemAt([line, picture], { x: 0, y: 0 }, 2)?.id, "p");
  assert.equal(touchesBox(line, { minX: 40, minY: -5, maxX: 60, maxY: 5 }), true);
  assert.equal(touchesBox(line, { minX: 40, minY: 10, maxX: 60, maxY: 20 }), false);
});

test("whiteboard: the eraser cuts ink in two and leaves text and pictures", () => {
  const stroke = makeStroke([0, 0, 50, 0, 100, 0], "#000", 2);
  const text = { id: "t", kind: "text" as const, text: "hi", size: 20, w: 20, h: 25, x: 50, y: 0, r: 0, s: 1, color: "#000" };
  const after = erase([stroke, text], { x: 50, y: 0 }, 5);
  const pieces = after.filter((i) => i.kind === "stroke");
  assert.equal(pieces.length, 2);
  assert.ok(after.some((i) => i.id === "t"));
  // Nothing under the eraser: the very same array comes back, so nothing is recorded for Undo.
  const untouched = [stroke];
  assert.equal(erase(untouched, { x: 50, y: 40 }, 5), untouched);
  // A whole stroke under the eraser is gone.
  assert.equal(erase([makeStroke([0, 0, 2, 0], "#000", 2)], { x: 1, y: 0 }, 10).length, 0);
  // Fast movements are swept, not skipped.
  assert.ok(sweep({ x: 0, y: 0 }, { x: 100, y: 0 }, 10).length >= 20);
  assert.equal(densify([0, 0, 10, 0], 2).length, 12);
});

/* ------------------------------------------------------------------------------------------ */
/* Groups                                                                                       */
/* ------------------------------------------------------------------------------------------ */

const groupRow = (id: string, studentId: string, name: string, extra: Record<string, unknown> = {}) => ({
  id,
  tutorId: "t",
  studentId,
  startsAt: new Date("2026-11-17T17:00:00Z"),
  minutes: 60,
  status: "scheduled" as const,
  topic: "Algebra",
  summary: null,
  homework: null,
  privateNotes: null,
  priceCents: 2500,
  charged: false,
  meetingUrl: "https://meet.example/group",
  seriesId: null,
  groupId: "g1",
  groupSessionId: "gs1",
  createdAt: new Date(),
  updatedAt: new Date(),
  studentName: name,
  studentHue: 1,
  ...extra,
});

test("groups: a group lesson shows once, where its first row was, with every student", () => {
  const solo = groupRow("a0", "s9", "Noa", { groupId: null, groupSessionId: null, startsAt: new Date("2026-11-17T15:00:00Z") });
  const rows = [solo, groupRow("b2", "s2", "Mila"), groupRow("b1", "s1", "Alex"), groupRow("b3", "s3", "Zoe")];
  const listed = combineSessions(rows, new Map([["g1", { name: "GCSE Maths", hue: 4 }]]));
  assert.equal(listed.length, 2);
  assert.equal(listed[0].session, null);
  assert.equal(listed[0].studentName, "Noa");
  const group = listed[1];
  assert.equal(group.studentName, "GCSE Maths");
  assert.equal(group.studentHue, 4);
  assert.equal(group.id, "b1", "led by the same row whichever list it came from");
  assert.deepEqual(group.session?.members.map((m) => m.name), ["Alex", "Mila", "Zoe"]);
  assert.equal(group.priceCents, 2500, "each student's price, not a total");

  // A deleted group's lessons still show once.
  const orphan = combineSessions([groupRow("c1", "s1", "Alex", { groupId: null })], new Map());
  assert.equal(orphan[0].studentName, "Group lesson");
});

test("groups: a group lesson waits to be logged until every student's row is", () => {
  assert.equal(sessionStatus(["completed", "scheduled"]), "scheduled");
  assert.equal(sessionStatus(["completed", "missed"]), "completed");
  assert.equal(sessionStatus(["missed", "cancelled"]), "missed");
  assert.equal(sessionStatus(["cancelled", "cancelled"]), "cancelled");
  const logged = combineSessions(
    [
      groupRow("b1", "s1", "Alex", { status: "missed", charged: true, summary: null }),
      groupRow("b2", "s2", "Mila", { status: "completed", charged: true, summary: "Factorising" }),
    ],
    new Map(),
  );
  assert.equal(logged[0].status, "completed");
  assert.equal(logged[0].summary, "Factorising", "the notes come from a row that was taught");
  assert.equal(logged[0].session?.members.find((m) => m.name === "Alex")?.status, "missed");
});

test("groups: a new group gets the colour used least", () => {
  assert.equal(leastUsedHue([], 6), 0);
  assert.equal(leastUsedHue([0, 1, 2], 6), 3);
  assert.equal(leastUsedHue([0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5], 6), 5);
});

test("groups: the tutor's calendar has one event per group lesson", () => {
  const feed = (id: string, session: string | null, status: string, updated: string) => ({
    id,
    student_id: id,
    starts_at: "2026-11-17T17:00:00Z",
    minutes: 60,
    status,
    topic: null,
    meeting_url: null,
    updated_at: updated,
    group_id: session ? "g1" : null,
    group_session_id: session,
  });
  const out = oncePerGroupLesson([
    feed("a", "gs1", "cancelled", "2026-11-01T00:00:00Z"),
    feed("b", "gs1", "scheduled", "2026-11-03T00:00:00Z"),
    feed("c", null, "scheduled", "2026-11-01T00:00:00Z"),
    feed("d", "gs2", "cancelled", "2026-11-01T00:00:00Z"),
    feed("e", "gs2", "cancelled", "2026-11-02T00:00:00Z"),
  ]);
  assert.deepEqual(out.map((l) => l.id), ["a", "c", "d"]);
  assert.equal(out[0].status, "scheduled", "cancelled only when cancelled for everyone");
  assert.equal(out[0].updated_at, "2026-11-03T00:00:00Z");
  assert.equal(out[2].status, "cancelled");
});

test("groups: one message to the group carries the lesson and its link", () => {
  const text = groupLessonMessage({
    groupName: "GCSE Maths",
    tutorName: "Maria",
    dateLabel: "Tue 17 Nov",
    time: "17:00",
    topic: "Algebra",
    meetingUrl: "https://meet.example/group",
  });
  assert.match(text, /^Hi everyone,/);
  assert.match(text, /Our next GCSE Maths lesson is on Tue 17 Nov at 17:00\./);
  assert.match(text, /Join here: https:\/\/meet\.example\/group/);
});

test("whiteboard: a small board is one picture, a big one is cut into pages with ink on them", () => {
  const dot = (x: number, y: number) => makeStroke([x, y, x + 10, y + 10], "#000", 4);
  assert.deepEqual(pageRects([]), []);
  const small = pageRects([dot(0, 0), dot(300, 200)]);
  assert.equal(small.length, 1);
  assert.ok(small[0].maxX - small[0].minX < PAGE.w, "a small board is cropped to what is drawn");
  // Ink at both ends of a wide board, nothing in between: the empty middle page is left out.
  const wide = pageRects([dot(0, 0), dot(3000, 0)]);
  assert.equal(wide.length, 2);
  for (const page of wide) {
    assert.equal(Math.round(page.maxX - page.minX), PAGE.w);
    assert.equal(Math.round(page.maxY - page.minY), PAGE.h);
  }
  assert.ok(wide[0].minX < wide[1].minX, "in reading order");
  // Two rows and two columns, read across then down.
  const grid = pageRects([dot(0, 0), dot(2000, 0), dot(0, 1400), dot(2000, 1400)]);
  assert.equal(grid.length, 4);
  assert.ok(grid[0].minY === grid[1].minY && grid[1].minX > grid[0].minX && grid[2].minY > grid[0].minY);
});

test("whiteboard: a highlighter mark stays a highlight when it is rubbed out in part or copied", () => {
  const mark = { ...makeStroke([0, 0, 50, 0, 100, 0, 150, 0, 200, 0], "#ffe94d", 20), kind: "stroke" as const, highlight: true };
  const cut = erase([mark], { x: 100, y: 0 }, 15);
  assert.equal(cut.length, 2, "cut in two");
  for (const piece of cut) assert.equal(piece.kind === "stroke" && piece.highlight, true);
  const [copy] = duplicate([mark], 10, 10);
  assert.equal(copy.kind === "stroke" && copy.highlight, true);
  assert.equal(itemAt([mark], { x: 120, y: 8 }, 0)?.id, mark.id, "hit across its full width");
});

test("whiteboard: a board from before pages keeps everything, each item on the page that holds it", () => {
  const dot = (x: number, y: number) => makeStroke([x, y, x + 10, y + 10], "#000", 4);
  const empty = upgradeBoard({ id: "b", owner: "t", name: "Board 1", items: [], camera: { x: 0, y: 0, z: 1 }, updatedAt: 1 });
  assert.equal(empty.pages.length, 1);
  assert.equal(empty.page, 0);
  assert.equal(empty.pages[0].landscape, true);
  assert.equal("items" in empty, false);

  // A small drawing is set in the middle of one sideways page.
  const [one] = pagesFromItems([dot(-500, -300), dot(-400, -250)]);
  const box = one.items.map(worldBox).reduce((a, b) => ({
    minX: Math.min(a.minX, b.minX), minY: Math.min(a.minY, b.minY), maxX: Math.max(a.maxX, b.maxX), maxY: Math.max(a.maxY, b.maxY),
  }));
  assert.ok(Math.abs((box.minX + box.maxX) / 2 - PAGE.w / 2) < 1 && Math.abs((box.minY + box.maxY) / 2 - PAGE.h / 2) < 1);

  // A wide one becomes two pages, each item on its sheet, nothing lost.
  const items = [dot(0, 0), dot(3000, 0), dot(3010, 20)];
  const pages = pagesFromItems(items);
  assert.equal(pages.length, 2);
  assert.deepEqual(pages.map((p) => p.items.length), [1, 2]);
  const sheet = pageSize(true);
  for (const page of pages) for (const item of page.items) assert.ok(item.x > 0 && item.x < sheet.w && item.y > 0 && item.y < sheet.h);

  // A board with pages keeps them, and a page number out of range is brought back in.
  const kept = upgradeBoard({ ...empty, pages, page: 9 });
  assert.equal(kept.pages, pages);
  assert.equal(kept.page, 1);
  assert.deepEqual(pageSize(false), { w: PAGE.h, h: PAGE.w });
});

test("whiteboard: the PDF has one A4 page per board page, the right way round, and a sound index", () => {
  const jpeg = (n: number) => new Uint8Array([0xff, 0xd8, ...Array.from({ length: n }, (_, i) => i % 256), 0xff, 0xd9]);
  const pdf = buildPdf([
    { jpeg: jpeg(50), width: 2400, height: 1696, landscape: true },
    { jpeg: jpeg(80), width: 1696, height: 2400, landscape: false },
  ]);
  const text = new TextDecoder("latin1").decode(pdf);
  assert.ok(text.startsWith("%PDF-1.4"));
  assert.ok(text.trimEnd().endsWith("%%EOF"));
  assert.match(text, /\/Count 2 /);
  assert.ok(text.includes(`/MediaBox [0 0 ${A4.long} ${A4.short}]`), "the first page is sideways");
  assert.ok(text.includes(`/MediaBox [0 0 ${A4.short} ${A4.long}]`), "the second is upright");
  assert.match(text, /\/Width 2400 \/Height 1696 .*\/Filter \/DCTDecode \/Length 54 /);
  // Every offset in the index points at the object it names.
  const start = Number(/startxref\n(\d+)/.exec(text)![1]);
  assert.ok(text.slice(start).startsWith("xref"));
  const rows = text.slice(start).split("\n").slice(3).filter((row) => / 00000 n $/.test(row));
  assert.equal(rows.length, 1 + 1 + 2 * 3);
  rows.forEach((row, i) => assert.ok(text.slice(Number(row.slice(0, 10))).startsWith(`${i + 1} 0 obj`), `object ${i + 1}`));
});

test("whiteboard: a mouse wheel zooms, two fingers on a trackpad move", () => {
  // Chrome and Safari: a wheel notch, and a trackpad, whose legacy delta is exactly -3 times.
  assert.equal(isMouseWheel({ deltaMode: 0, deltaX: 0, deltaY: 100, wheelDeltaY: -120 }), true);
  assert.equal(isMouseWheel({ deltaMode: 0, deltaX: 0, deltaY: 4, wheelDeltaY: -12 }), false);
  assert.equal(isMouseWheel({ deltaMode: 0, deltaX: 3, deltaY: 10, wheelDeltaY: -30 }), false);
  // Firefox: a mouse wheel scrolls in lines, a trackpad in pixels.
  assert.equal(isMouseWheel({ deltaMode: 1, deltaX: 0, deltaY: 3 }), true);
  assert.equal(isMouseWheel({ deltaMode: 0, deltaX: 0, deltaY: 12 }), false);
});

/* ---------------------------------------------------------------------------------------------- */
/* The tutor directory                                                                            */
/* ---------------------------------------------------------------------------------------------- */

test("directory: a page's address is plain letters, and a name makes a good one", () => {
  assert.equal(isSlug("maria-georgiou"), true);
  assert.equal(isSlug("m2"), false);
  for (const bad of ["Maria", "maria georgiou", "-maria", "maria-", "maria--g", "maría", "a".repeat(41)]) {
    assert.equal(isSlug(bad), false, bad);
  }
  assert.equal(slugify("Maria Georgiou"), "maria-georgiou");
  assert.equal(slugify("  Chloé  D'Arcy-Martin "), "chloe-d-arcy-martin");
  assert.equal(slugify("Μαρία Γεωργίου"), "maria-georgiou");
  assert.equal(slugify("Li"), "tutor-li");
  assert.equal(slugify("🦊"), "tutor");
  assert.equal(isSlug(slugify("Dr. " + "Bartholomew ".repeat(8))), true);
});

test("directory: what a visitor types becomes the words to look for", () => {
  assert.deepEqual(searchTerms("Maths for GCSE"), ["maths|math|mathematics|μαθηματικα", "gcse|igcse"]);
  assert.deepEqual(searchTerms("IB Physics HL tutor"), ["ib|international baccalaureate", "physics|φυσικη", "hl"]);
  // Accents and capitals do not matter, and Greek finds the English spelling too.
  assert.deepEqual(searchTerms("Français"), ["francais|french|γαλλικα"]);
  assert.deepEqual(searchTerms("ΜΑΘΗΜΑΤΙΚΆ"), ["μαθηματικα|maths|math|mathematics"]);
  assert.deepEqual(searchTerms("a-level chemistry"), ["level", "chemistry|χημεια"]);
  // Nothing typed can change the shape of the query: only letters and numbers get through.
  assert.deepEqual(searchTerms("c++ & (python) | 'sql':*"), ["c", "python", "sql"]);
  assert.deepEqual(searchTerms("   "), []);
  // A search made only of filler keeps its words, and six words is the most.
  assert.deepEqual(searchTerms("the"), ["the"]);
  assert.equal(searchTerms("one two three four five six seven eight").length, 6);
  assert.deepEqual(searchTerms("piano piano"), ["piano"]);
});

test("directory: a search is kept in the address", () => {
  const search = readSearch(new URLSearchParams("q=+GCSE+maths&online=1&near=1&city=Nicosia&lang=Greek"));
  assert.deepEqual(search, { query: "GCSE maths", online: true, inPerson: true, city: "Nicosia", language: "Greek" });
  assert.equal(searchHref(search), "/find?q=GCSE+maths&online=1&near=1&city=Nicosia&lang=Greek");
  assert.equal(searchHref(readSearch(new URLSearchParams(""))), "/find");
  // A language that is not on the list, and a town without "in person", are dropped.
  assert.equal(readSearch(new URLSearchParams("lang=Klingon")).language, "");
  assert.equal(searchHref({ query: "", online: false, inPerson: false, city: "Nicosia", language: "" }), "/find");
});

test("directory: a course and a tutor in a few words", () => {
  assert.equal(
    courseFacts({ level: "GCSE", format: "one_to_one", minutes: 60, priceCents: 4000 }, "EUR"),
    "GCSE · One to one · 1 h · €40.00 a lesson",
  );
  assert.equal(courseFacts({ level: null, format: "either", minutes: null, priceCents: null }, "EUR"), "One to one or group");
  assert.equal(whereWords({ online: true, inPerson: true, city: "Nicosia" }), "Online · In person in Nicosia");
  assert.equal(whereWords({ online: false, inPerson: true, city: null }), "In person");
  assert.equal(fromPrice([{ priceCents: null }, { priceCents: 6000 }, { priceCents: 4000 }], "EUR"), "From €40.00 a lesson");
  assert.equal(fromPrice([{ priceCents: null }], "EUR"), null);
  assert.equal(photoUrl("https://db.example", "11111111-1111-4111-8111-111111111111.jpg"), "https://db.example/storage/v1/object/public/profile-photos/11111111-1111-4111-8111-111111111111.jpg");
  assert.equal(photoUrl("https://db.example", "../materials/secret.pdf"), null);
});

const request = {
  name: " Anna Petrou ",
  email: "anna@example.com",
  phone: "",
  forWhom: "child",
  studentName: "Nikos",
  message: "Hello, do you have space on Tuesday afternoons?",
  courseId: "",
  website: "",
  took: 9000,
};

test("directory: a request is checked before it is sent", () => {
  const good = checkEnquiry(request);
  assert.ok(good.ok && !good.bot);
  assert.deepEqual(good.ok && good.values, {
    name: "Anna Petrou",
    email: "anna@example.com",
    phone: null,
    forWhom: "child",
    studentName: "Nikos",
    message: "Hello, do you have space on Tuesday afternoons?",
    courseId: null,
  });
  // A child's name is kept only when the lessons are for a child.
  const me = checkEnquiry({ ...request, forWhom: "me" });
  assert.equal(me.ok && me.values.studentName, null);

  const refused = (change: Record<string, unknown>, said: RegExp) => {
    const result = checkEnquiry({ ...request, ...change });
    assert.ok(!result.ok && said.test(result.error), JSON.stringify(change));
  };
  refused({ name: "" }, /your name/);
  refused({ email: "", phone: "" }, /email address or a phone number/);
  refused({ email: "anna@" }, /email address/);
  refused({ email: "", phone: "12" }, /country code/);
  refused({ message: "Hi" }, /little more/);
  refused({ message: "x".repeat(1501) }, /under 1500/);
  refused({ message: "Buy <a href='https://spam.example'>this</a> now" }, /plain text/);
  refused({ message: "See https://a.example http://b.example and www.c.example today" }, /two links/);
  refused({ courseId: "not-a-course" }, /no longer listed/);
  // Not a string at all: treated as empty, never trusted.
  refused({ name: { toString: () => "x" } }, /your name/);

  // A program fills the hidden field, or answers faster than a person can write.
  for (const change of [{ website: "https://spam.example" }, { took: 300 }, { took: undefined }, { took: "9000" }]) {
    const bot = checkEnquiry({ ...request, ...change });
    assert.ok(bot.ok && bot.bot, JSON.stringify(change));
  }
});

test("directory: one sender is one address, or one home's share of IPv6", () => {
  assert.equal(senderBucket("203.0.113.7"), "203.0.113.7");
  assert.equal(senderBucket("2A02:1234:5678:9abc:1:2:3:4"), "2a02:1234:5678:9abc");
  assert.equal(senderBucket("2a02:1234:5678:9abc:ffff:ffff:ffff:ffff"), "2a02:1234:5678:9abc");
  assert.equal(senderBucket("2a02:1234::1"), "2a02:1234:0:0");
  assert.equal(senderBucket("::1"), "0:0:0:0");
  assert.notEqual(senderBucket("2a02:1234:5678:9abd::1"), senderBucket("2a02:1234:5678:9abc::1"));
});

/** Runs the Worker with a stand-in for Supabase that records every call and answers `answer`. */
async function withRecordedCalls<T>(answer: unknown, run: () => Promise<T>) {
  const calls: { url: string; method: string; body: string; headers: Record<string, string> }[] = [];
  const real = globalThis.fetch;
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    calls.push({
      url: String(input),
      method: init?.method ?? "GET",
      body: typeof init?.body === "string" ? init.body : "",
      headers: { ...(init?.headers as Record<string, string>) },
    });
    return new Response(JSON.stringify(answer));
  }) as typeof fetch;
  try {
    return { result: await run(), calls };
  } finally {
    globalThis.fetch = real;
  }
}

const post = (path: string, body: unknown, headers: Record<string, string> = { origin: "https://app.example" }) =>
  handle(
    new Request(`https://app.example${path}`, {
      method: "POST",
      headers: { "content-type": "application/json", ...headers },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
    env,
  );

test("worker: a request from a tutor's page is stored with its own fields only, in one call", async () => {
  const { result, calls } = await withRecordedCalls("sent", () =>
    post("/api/t/maria-georgiou/enquiries", { ...request, tutor_id: TUTOR_ID, status: "accepted", approved_at: "now" }, {
      origin: "https://app.example",
      "cf-connecting-ip": "203.0.113.7",
    }),
  );
  assert.deepEqual(await result.json(), { ok: true, data: null });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "https://db.example/rest/v1/rpc/record_enquiry");
  assert.equal(calls[0].headers.apikey, "service-key");
  const sent = JSON.parse(calls[0].body) as Record<string, unknown>;
  // Nothing a visitor adds to the form reaches the database: only these fields are passed on.
  assert.deepEqual(Object.keys(sent).sort(), [...ENQUIRY_FIELDS].sort());
  assert.equal(sent.p_slug, "maria-georgiou");
  assert.equal(sent.p_name, "Anna Petrou");
  assert.equal(sent.p_for, "child");
  // The sender is a keyed hash: never the address, and the same address gives the same key.
  assert.match(String(sent.p_sender), /^[0-9a-f]{32}$/);
  assert.doesNotMatch(calls[0].body, /203\.0\.113\.7/);
  const again = await senderKey(env, new Request("https://app.example/", { headers: { "cf-connecting-ip": "203.0.113.7" } }));
  const other = await senderKey(env, new Request("https://app.example/", { headers: { "cf-connecting-ip": "203.0.113.8" } }));
  assert.equal(again, sent.p_sender);
  assert.notEqual(other, sent.p_sender);
});

test("worker: a request is refused from another site, when it is too big, or when a program wrote it", async () => {
  // Another site's form, or no page at all: nothing is read or written.
  for (const headers of [{ origin: "https://evil.example" }, {}] as Record<string, string>[]) {
    const { result, calls } = await withRecordedCalls("sent", () => post("/api/t/maria-georgiou/enquiries", request, headers));
    assert.equal(result.status, 404, JSON.stringify(headers));
    assert.deepEqual(calls, []);
  }
  const notAnAddress = await withRecordedCalls("sent", () => post("/api/t/Not%20A%20Slug/enquiries", request));
  assert.equal(notAnAddress.result.status, 404);
  assert.deepEqual(notAnAddress.calls, []);

  const big = await withRecordedCalls("sent", () => post("/api/t/maria-georgiou/enquiries", { ...request, extra: "x".repeat(9000) }));
  assert.deepEqual(await big.result.json(), { ok: false, error: "That message is too long." });
  assert.deepEqual(big.calls, []);

  const broken = await withRecordedCalls("sent", () => post("/api/t/maria-georgiou/enquiries", "{not json"));
  assert.equal(((await broken.result.json()) as { ok: boolean }).ok, false);
  assert.deepEqual(broken.calls, []);

  const invalid = await withRecordedCalls("sent", () => post("/api/t/maria-georgiou/enquiries", { ...request, email: "", phone: "" }));
  assert.match(((await invalid.result.json()) as { error: string }).error, /email address or a phone number/);
  assert.deepEqual(invalid.calls, []);

  // A program hears "sent" like anyone else, and nothing is stored.
  const bot = await withRecordedCalls("sent", () => post("/api/t/maria-georgiou/enquiries", { ...request, website: "https://spam.example" }));
  assert.deepEqual(await bot.result.json(), { ok: true, data: null });
  assert.deepEqual(bot.calls, []);
});

test("worker: the database's answer to a request is said in plain words", async () => {
  const said = async (outcome: string) => {
    const { result } = await withRecordedCalls(outcome, () => post("/api/t/maria-georgiou/enquiries", request));
    return (await result.json()) as { ok: boolean; error?: string };
  };
  assert.match((await said("limited")).error ?? "", /several requests/);
  assert.match((await said("busy")).error ?? "", /a lot of requests today/);
  assert.match((await said("gone")).error ?? "", /not taking requests/);
  assert.equal((await said("sent")).ok, true);
});

test("worker: a tutor's photo needs their session", async () => {
  for (const path of ["/api/profile-photo", "/api/profile-photo/finish", "/api/profile-photo/remove"]) {
    const signedOut = await withRecordedCalls([], () => post(path, { size: 1000, key: "11111111-1111-4111-8111-111111111111.jpg" }));
    assert.equal(signedOut.result.status, 401, path);
    assert.deepEqual(signedOut.calls, [], path);
    const foreign = await withRecordedCalls([], () => post(path, {}, { origin: "https://evil.example", authorization: "Bearer abc" }));
    assert.equal(foreign.result.status, 404, path);
    assert.deepEqual(foreign.calls, [], path);
  }
});

test("directory: the public pages ask the database's two public functions, with the public key only", async () => {
  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://db.example";
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "publishable-key";
  const found = {
    tutors: [
      {
        slug: "maria-georgiou",
        name: "Maria G.",
        headline: "Maths and physics",
        about: null,
        photo: null,
        languages: ["English", "Greek"],
        online: true,
        in_person: true,
        city: "Nicosia",
        currency: "EUR",
        timezone: "Europe/Nicosia",
        courses: [{ id: "c1", title: "GCSE Maths", subject: "Maths", level: "GCSE", format: "one_to_one", minutes: 60, price_cents: 4000, description: null, match: true }],
      },
    ],
    more: false,
    subjects: ["Maths"],
  };
  const search = await withRecordedCalls(found, () =>
    findTutors({ query: "GCSE maths", online: true, inPerson: false, city: "Nicosia", language: "Greek" }, 20),
  );
  assert.equal(search.calls.length, 1);
  assert.equal(search.calls[0].url, "https://db.example/rest/v1/rpc/find_tutors");
  assert.deepEqual(search.calls[0].headers, { apikey: "publishable-key", "Content-Type": "application/json" });
  assert.deepEqual(JSON.parse(search.calls[0].body), {
    p_terms: ["gcse|igcse", "maths|math|mathematics|μαθηματικα"],
    p_online: true,
    p_in_person: false,
    // A town only narrows the search together with "in person".
    p_city: "",
    p_language: "Greek",
    p_offset: 20,
  });
  assert.equal(search.result.tutors[0].courses[0].priceCents, 4000);
  assert.equal(search.result.tutors[0].inPerson, true);

  const page = await withRecordedCalls(found.tutors[0], () => tutorPage("maria-georgiou"));
  assert.equal(page.calls[0].url, "https://db.example/rest/v1/rpc/tutor_page");
  assert.deepEqual(JSON.parse(page.calls[0].body), { p_slug: "maria-georgiou" });
  assert.equal(page.result?.name, "Maria G.");
  // An address that cannot be a page asks nothing.
  const nowhere = await withRecordedCalls(null, () => tutorPage("../../students"));
  assert.equal(nowhere.result, null);
  assert.deepEqual(nowhere.calls, []);
  const unlisted = await withRecordedCalls(null, () => tutorPage("nobody-here"));
  assert.equal(unlisted.result, null);
});

test("accounts: a parent or student starts on Home, a tutor on Today, and anything unknown is a tutor", () => {
  assert.deepEqual(ACCOUNT_KINDS.map((k) => k.kind), ["tutor", "parent", "student"]);
  assert.equal(readKind("parent"), "parent");
  assert.equal(readKind("student"), "student");
  // Accounts made before the choice existed, and anything odd sent by hand, are tutors.
  for (const odd of [undefined, null, "", "tutor", "admin", "Parent", 1]) assert.equal(readKind(odd), "tutor");
  assert.equal(homeOf("tutor"), "/today");
  assert.equal(homeOf("parent"), "/home");
  assert.equal(homeOf("student"), "/home");
});


test("worker: a parent's account home reads only the pages it added, and never files or private notes", async () => {
  const { result, asked } = await withFakeSupabase(() => handle(signedIn("/api/home"), env), {
    user: { id: ACCOUNT_ID, kind: "parent" },
  });
  const body = await result.text();
  assert.equal(result.status, 200);
  assert.match(body, /"kind":"parent"/);
  assert.match(body, new RegExp(`"links":\\[\\{"parent_id":"${PARENT_ID}","tutor_id":"${TUTOR_ID}","token":"${PARENT_TOKEN}"\\}\\]`));
  assert.match(body, /"price_cents":4500/);
  assert.match(body, /"payment_note":"IBAN"/);
  assert.ok(asked.some((q) => q.includes(`parent_links?account_id=eq.${ACCOUNT_ID}`)), "only this account's own pages");
  for (const text of [...asked, body]) {
    assert.doesNotMatch(text, /materials|storage|file_name|private_notes|PRIVATE|Worksheet/);
    assert.doesNotMatch(text, /[(,=]notes\b/);
  }
  for (const select of Object.values(PARENT_HOME)) assert.doesNotMatch(select, /storage|file|notes|url/);
  // However many tutors: the same few reads (the free plan allows 50 a request).
  assert.ok(asked.length <= 10, `${asked.length} requests`);
});

test("worker: a page whose link the tutor has replaced lapses, and nothing of it is read", async () => {
  const { result, asked } = await withFakeSupabase(() => handle(signedIn("/api/home"), env), {
    user: { id: ACCOUNT_ID, kind: "parent" },
    linkToken: "o".repeat(32),
  });
  const body = await result.text();
  assert.match(body, /"links":\[\]/);
  assert.match(body, new RegExp(`"lapsed":\\[\\{"parent_id":"${PARENT_ID}"\\}\\]`));
  assert.ok(!asked.some((q) => /\/(students|lessons|transactions|tutors)\?/.test(q)), asked.join("\n"));
});

test("worker: only a parent's account adds a parent page, kept with the link it was added by", async () => {
  const claim = (user?: { id: string; kind: string }) =>
    withFakeSupabase(() => handle(signedIn(`/api/p/${PARENT_TOKEN}/claim`, { method: "POST", body: "{}" }), env), { user });

  const nobody = await claim();
  assert.equal(nobody.result.status, 401);
  assert.deepEqual(nobody.sent, []);

  for (const kind of ["student", "tutor"]) {
    const other = await claim({ id: ACCOUNT_ID, kind });
    assert.deepEqual(await other.result.json(), { ok: false, error: "Only a parent's account can add this page." });
    assert.deepEqual(other.sent, [], `${kind} wrote nothing`);
  }

  // Already on this account with this link: written again, nothing new.
  const parent = await claim({ id: ACCOUNT_ID, kind: "parent" });
  assert.deepEqual(await parent.result.json(), { ok: true, data: { added: false } });
  assert.equal(parent.sent.length, 1);
  assert.match(parent.sent[0], /^POST \/rest\/v1\/parent_links /);
  assert.deepEqual(JSON.parse(parent.sent[0].split(" ").slice(2).join(" ")), { account_id: ACCOUNT_ID, parent_id: PARENT_ID, token: PARENT_TOKEN });

  // A tutor's account has no home here, and a student's has no parent pages.
  const tutor = await withFakeSupabase(() => handle(signedIn("/api/home"), env), { user: { id: ACCOUNT_ID, kind: "tutor" } });
  assert.equal(tutor.result.status, 404);
  const student = await withFakeSupabase(() => handle(signedIn("/api/home"), env), { user: { id: ACCOUNT_ID, kind: "student" } });
  const body = await student.result.text();
  assert.match(body, /"kind":"student"/);
  assert.ok(!student.asked.some((q) => q.includes("parent_links")), "a student's home reads no parent pages");
  assert.doesNotMatch(body, /parent_id|parent_links|cents|IBAN/);
});

test("worker: only a student's account adds a student page, kept with the link it was added by", async () => {
  const claim = (user?: { id: string; kind: string }, options: { archived?: boolean } = {}) =>
    withFakeSupabase(() => handle(signedIn(`/api/s/${STUDENT_TOKEN}/claim`, { method: "POST", body: "{}" }), env), { user, ...options });

  const nobody = await claim();
  assert.equal(nobody.result.status, 401);
  assert.deepEqual(nobody.sent, []);

  for (const kind of ["parent", "tutor"]) {
    const other = await claim({ id: ACCOUNT_ID, kind });
    assert.deepEqual(await other.result.json(), { ok: false, error: "Only a student's account can add this page." });
    assert.deepEqual(other.sent, [], `${kind} wrote nothing`);
  }

  const student = await claim({ id: ACCOUNT_ID, kind: "student" });
  assert.deepEqual(await student.result.json(), { ok: true, data: { added: false } });
  assert.equal(student.sent.length, 1);
  assert.match(student.sent[0], /^POST \/rest\/v1\/student_links /);
  // Added again later: the same row, with the newer link.
  assert.ok(student.asked.includes("/rest/v1/student_links?on_conflict=account_id,student_id"), student.asked.join("\n"));
  assert.deepEqual(JSON.parse(student.sent[0].split(" ").slice(2).join(" ")), { account_id: ACCOUNT_ID, student_id: STUDENT_ID, token: STUDENT_TOKEN });

  // An archived student's link opens nothing, so it adds nothing.
  const archived = await claim({ id: ACCOUNT_ID, kind: "student" }, { archived: true });
  assert.deepEqual(await archived.result.json(), { ok: false, error: "This link is no longer active. Ask your tutor for a new one." });
  assert.deepEqual(archived.sent, []);

  // Not a link at all: nothing is asked.
  const bogus = await withFakeSupabase(() => handle(signedIn("/api/s/nope/claim", { method: "POST", body: "{}" }), env), {
    user: { id: ACCOUNT_ID, kind: "student" },
  });
  assert.equal(bogus.result.status, 404);
  assert.deepEqual(bogus.asked, []);
});

test("worker: a student's home lists the pages it added, and lapses one whose link was replaced or whose student is archived", async () => {
  const home = (options: { linkToken?: string; archived?: boolean } = {}) =>
    withFakeSupabase(() => handle(signedIn("/api/home"), env), { user: { id: ACCOUNT_ID, kind: "student" }, ...options });

  const live = await home();
  const body = await live.result.text();
  const sent = [{ id: "e1", tutor: "Maria R.", slug: "maria-rossi", course: "GCSE Maths", child: "Sam", sent_at: "2026-12-08T10:00:00Z", answer: "waiting" }];
  assert.equal(body, JSON.stringify({ kind: "student", links: [{ student_id: STUDENT_ID, token: STUDENT_TOKEN }], lapsed: [], requests: sent, parents: [] }));
  assert.ok(live.asked.some((q) => q.includes(`student_links?account_id=eq.${ACCOUNT_ID}`)), "only this account's own pages");
  // The home itself reads no lessons, files or money: each page is read through its own link.
  assert.ok(!live.asked.some((q) => /\/(lessons|materials|transactions|tutors)\?/.test(q)), live.asked.join("\n"));
  for (const select of Object.values(STUDENT_HOME)) assert.doesNotMatch(select, /cents|currency|payment|notes|parent/);

  for (const options of [{ linkToken: "o".repeat(32) }, { archived: true }]) {
    const lapsed = await home(options);
    assert.equal(
      await lapsed.result.text(),
      JSON.stringify({ kind: "student", links: [], lapsed: [{ student_id: STUDENT_ID }], requests: sent, parents: [] }),
      JSON.stringify(options),
    );
  }
});

test("home: each tutor's balance, the next lessons from all of them, and each child once across tutors", () => {
  const at = (iso: string) => new Date(iso);
  const lesson = (id: string, studentId: string, iso: string, status: "completed" | "scheduled", extra: Partial<HomeParentPage["children"][number]["lessons"][number]> = {}) => ({
    id, studentId, startsAt: at(iso), minutes: 60, status, topic: null, summary: null, homework: null,
    priceCents: 4500, charged: status === "completed", groupName: null, ...extra,
  });
  const child = (id: string, name: string, lessons: ReturnType<typeof lesson>[], paid = 0) => ({
    student: { id, name, subject: "Maths", hue: 1, studentToken: "s".repeat(32), billing: "lesson" as const, monthlyCents: null },
    lessons,
    transactions: paid
      ? [{ id: `t-${id}`, tutorId: "", studentId: id, kind: "payment" as const, amountCents: paid, occurredOn: "2026-12-01", method: null, note: null, period: null, createdAt: at("2026-12-01T10:00:00Z") }]
      : [],
  });
  const page = (token: string, tutor: string, children: ReturnType<typeof child>[]): HomeParentPage => ({
    token, parentId: `p-${token}`, childName: null, children,
    tutor: { name: tutor, email: "t@example.com", phone: null, timezone: "Europe/Lisbon", currency: "EUR", paymentNote: "IBAN" },
  });
  const now = at("2026-12-09T12:00:00Z");
  const pages = [
    page("b".repeat(32), "Ben Ortiz", [
      child("s3", "alex  JANSEN", [
        lesson("l5", "s3", "2026-12-10T16:00:00Z", "scheduled"),
        lesson("l4", "s3", "2026-12-02T16:00:00Z", "completed", { homework: "Essay plan", topic: "Poetry" }),
      ], 9000),
    ]),
    page("a".repeat(32), "Maria Rossi", [
      child("s1", "Alex Jansen", [
        lesson("l3", "s1", "2026-12-12T17:00:00Z", "scheduled"),
        lesson("l2", "s1", "2026-12-05T17:00:00Z", "completed", { homework: "Ex. 4", topic: "Quadratics" }),
        lesson("l1", "s1", "2026-11-28T17:00:00Z", "completed", { homework: "Ex. 1" }),
      ]),
      child("s2", "Emma Jansen", [lesson("l6", "s2", "2026-12-09T11:30:00Z", "scheduled")]),
    ]),
  ];
  const home = summarizeHome(pages, now);

  // Maria is owed two lessons; Ben was paid ahead; whoever is owed comes first.
  assert.deepEqual(home.tutors.map((t) => [t.tutorName, t.dueCents, t.creditCents, t.unpaidLessons]), [
    ["Maria Rossi", 9000, 0, 2],
    ["Ben Ortiz", 0, 4500, 0],
  ]);
  // Emma's lesson started 30 minutes ago and is still on: it counts as coming up.
  assert.deepEqual(home.coming.map((l) => l.id), ["l6", "l5", "l3"]);
  // Alex once, with both tutors, and the latest homework from each.
  assert.deepEqual(home.children.map((c) => [c.name, c.tutors.map((t) => [t.tutorName, t.homework?.text])]), [
    ["alex JANSEN", [["Ben Ortiz", "Essay plan"], ["Maria Rossi", "Ex. 4"]]],
    ["Emma Jansen", [["Maria Rossi", undefined]]],
  ]);
  assert.equal(summarizeHome(pages, now, 2).coming.length, 2);
  assert.deepEqual(summarizeHome([], now), { tutors: [], coming: [], children: [], calendar: [] });
  // The calendar: the past week and the next four, from every tutor, with whose it is and what
  // each lesson costs: paid or due once given, the price of one to come.
  const money = (m: (typeof home.calendar)[number]["money"]) =>
    !m ? null : m.kind === "monthly" ? "monthly" : m.kind === "price" ? `price ${m.cents}` : `${m.state} ${m.cents}`;
  assert.deepEqual(home.calendar.map((l) => [l.key.slice(33), l.child, l.tutorName, money(l.money)]), [
    ["l4", "alex  JANSEN", "Ben Ortiz", "paid 4500"],
    ["l2", "Alex Jansen", "Maria Rossi", "due 4500"],
    ["l6", "Emma Jansen", "Maria Rossi", "price 4500"],
    ["l5", "alex  JANSEN", "Ben Ortiz", "price 4500"],
    ["l3", "Alex Jansen", "Maria Rossi", "price 4500"],
  ]);
  const earlier = summarizeHome(pages, at("2026-10-01T12:00:00Z"));
  assert.deepEqual(earlier.calendar.map((l) => l.key), [], "nothing more than four weeks ahead");
  // A child's own records, shared with the parent: no page of the parent's to open or remove,
  // and a monthly fee says so instead of a price.
  const monthly = child("s9", "Sam Jansen", [lesson("l9", "s9", "2026-12-11T15:00:00Z", "scheduled")]);
  monthly.student.billing = "month" as never;
  const shared = summarizeHome([{ ...page("c".repeat(32), "Ana Silva", [monthly]), token: null, parentId: "", childName: "Sam Jansen" }], now);
  assert.deepEqual(shared.tutors.map((t) => [t.tutorName, t.token, t.childName]), [["Ana Silva", null, "Sam Jansen"]]);
  assert.equal(shared.children[0].tutors[0].token, null);
  assert.deepEqual(shared.calendar.map((l) => money(l.money)), ["monthly"]);
});

test("student home: every tutor's lessons in one calendar, each with the right Join link, and the latest homework from each", () => {
  const at = (iso: string) => new Date(iso);
  const GROUP = "g".repeat(8);
  const lesson = (id: string, iso: string, extra: Partial<HomeStudentPage["upcoming"][number]> = {}) => ({
    id, startsAt: at(iso), minutes: 60, meetingUrl: null, groupId: null, groupName: null, ...extra,
  });
  const page = (
    token: string,
    tutor: string,
    subject: string,
    extra: Partial<Pick<HomeStudentPage, "upcoming" | "homeworkLesson" | "groups">> & { studentUrl?: string; tutorUrl?: string } = {},
  ): HomeStudentPage => ({
    token,
    studentId: `id-${token}`,
    student: { name: "Alex Jansen", subject, meetingUrl: extra.studentUrl ?? null },
    tutor: { name: tutor, email: "t@example.com", timezone: "Europe/Lisbon", meetingUrl: extra.tutorUrl ?? null },
    materials: [],
    nextLesson: extra.upcoming?.[0] ?? null,
    upcoming: extra.upcoming ?? [],
    homeworkLesson: extra.homeworkLesson ?? null,
    groups: extra.groups ?? [],
  });
  const pages = [
    page("a".repeat(32), "Maria Rossi", "Maths", {
      studentUrl: "https://meet.example/alex",
      tutorUrl: "https://meet.example/maria",
      groups: [{ id: GROUP, name: "GCSE Maths", subject: null, meetingUrl: "https://meet.example/gcse", nextLesson: null, materials: [] }],
      upcoming: [
        // A group lesson: joined by the group's link, never the student's own one-to-one link.
        lesson("l1", "2026-12-12T17:00:00Z", { groupId: GROUP, groupName: "GCSE Maths" }),
        // Their own lesson: their own link.
        lesson("l3", "2026-12-15T17:00:00Z"),
        // Further than four weeks ahead: not in the calendar.
        lesson("l9", "2027-01-20T17:00:00Z"),
      ],
      homeworkLesson: { id: "h1", startsAt: at("2026-12-05T17:00:00Z"), homework: "Ex. 4" },
    }),
    page("b".repeat(32), "Ben Ortiz", "English", {
      // No links of its own: the tutor's, and Ben has none, so no Join.
      upcoming: [lesson("l2", "2026-12-10T16:00:00Z", { minutes: 45 }), lesson("l4", "2026-12-17T16:00:00Z", { meetingUrl: "https://meet.example/once" })],
      homeworkLesson: { id: "h2", startsAt: at("2026-12-08T16:00:00Z"), homework: "Essay plan" },
    }),
    page("c".repeat(32), "Ana Silva", "Physics"),
  ];
  const home = summarizeStudentHome(pages, at("2026-12-09T12:00:00Z"));
  assert.deepEqual(home.calendar.map((l) => [l.key.slice(33), l.tutorName, l.what, l.link]), [
    ["l2", "Ben Ortiz", "English", null],
    ["l1", "Maria Rossi", "GCSE Maths", "https://meet.example/gcse"],
    ["l3", "Maria Rossi", "Maths", "https://meet.example/alex"],
    ["l4", "Ben Ortiz", "English", "https://meet.example/once"],
  ]);
  assert.deepEqual(home.coming.map((l) => [l.id, l.tutorName]), [
    ["l2", "Ben Ortiz"],
    ["l1", "Maria Rossi"],
  ]);
  assert.deepEqual(home.homework.map((h) => [h.tutorName, h.text]), [
    ["Ben Ortiz", "Essay plan"],
    ["Maria Rossi", "Ex. 4"],
  ]);
  // Every page stays, by tutor: Ana has nothing booked yet but her shelf is still there.
  assert.deepEqual(home.pages.map((p) => p.tutor.name), ["Ana Silva", "Ben Ortiz", "Maria Rossi"]);
  assert.doesNotMatch(JSON.stringify(home), /cents|currency|payment/);
  assert.deepEqual(summarizeStudentHome([]), { coming: [], calendar: [], homework: [], pages: [] });
});

test("accounts: an invite to come back to is a student or parent link, and nothing else", () => {
  const token = "A".repeat(32);
  assert.deepEqual(inviteNext(`/s/${token}`), { path: `/s/${token}`, kind: "student" });
  assert.deepEqual(inviteNext(`/p/${token}`), { path: `/p/${token}`, kind: "parent" });
  for (const odd of [undefined, null, "", "/home", "/today", `//evil.example/s/${token}`, `https://evil.example/s/${token}`, `/s/${token}/files/x`, "/s/short", `/x/${token}`, `/s/${token}?a=1`])
    assert.equal(inviteNext(odd), null, String(odd));
});

test("worker: a student or parent page opens only for the account that added its link, or its tutor", async () => {
  for (const [kind, path, table] of [
    ["student", `/api/s/${STUDENT_TOKEN}`, "student_links"],
    ["parent", `/api/p/${PARENT_TOKEN}`, "parent_links"],
  ] as const) {
    // Signed out: the invite to sign in, and nothing read.
    const out = await withFakeSupabase(() => handle(new Request(`https://app.example${path}`), env));
    assert.equal(out.result.status, 401, `${kind} signed out`);
    assert.deepEqual(out.asked, [], `${kind} signed out read nothing`);

    // The account that added it.
    const own = await withFakeSupabase(() => handle(signedIn(path), env), { user: { id: ACCOUNT_ID, kind } });
    assert.equal(own.result.status, 200, `${kind} own account`);
    assert.ok(own.asked.some((q) => q.startsWith(`/rest/v1/${table}?account_id=eq.${ACCOUNT_ID}&token=eq.`)), `${kind} checked the account's link`);

    // Another account of the right kind: not theirs (the page then tries to add it), and nothing of the family is read.
    const other = await withFakeSupabase(() => handle(signedIn(path), env), { user: { id: ACCOUNT_ID, kind }, linkAccount: PARENT_ID });
    assert.equal(other.result.status, 403, `${kind} someone else's`);
    assert.ok(!other.asked.some((q) => /\/(tutors|materials|lessons|transactions|group_members)\?/.test(q)), other.asked.join("\n"));

    // A link added with an older link than the record's current one: not theirs either.
    const replaced = await withFakeSupabase(() => handle(signedIn(path), env), { user: { id: ACCOUNT_ID, kind }, linkToken: "o".repeat(32) });
    assert.equal(replaced.result.status, 403, `${kind} replaced link`);

    // The tutor whose record it is previews it.
    const tutor = await withFakeSupabase(() => handle(signedIn(path), env), { user: { id: TUTOR_ID, kind: "tutor" }, linkAccount: PARENT_ID });
    assert.equal(tutor.result.status, 200, `${kind} tutor's preview`);
  }
});

test("worker: a student's files and uploads need the account that holds the link", async () => {
  const file = `/s/${STUDENT_TOKEN}/files/${STUDENT_ID}`;
  const out = await withFakeSupabase(() => handle(new Request(`https://app.example${file}`), env));
  assert.equal(out.result.status, 302);
  assert.equal(out.result.headers.get("location"), `/s/${STUDENT_TOKEN}`);
  assert.deepEqual(out.asked, []);
  const other = await withFakeSupabase(() => handle(signedIn(file), env), { user: { id: ACCOUNT_ID, kind: "student" }, linkAccount: PARENT_ID });
  assert.equal(other.result.status, 404);
  assert.ok(!other.asked.some((q) => q.includes("/materials?")), "someone else's link read a file");

  const upload = (init: RequestInit, options: { linkAccount?: string; user?: { id: string; kind: string } } = {}) =>
    withFakeSupabase(
      () => handle(signedIn(`/api/s/${STUDENT_TOKEN}/uploads`, { method: "POST", body: JSON.stringify({ fileName: "w.pdf", size: 1000, contentType: "application/pdf" }), ...init }), env),
      options,
    );
  const nobody = await withFakeSupabase(() => post(`/api/s/${STUDENT_TOKEN}/uploads`, { fileName: "w.pdf", size: 1000, contentType: "application/pdf" }));
  assert.equal(nobody.result.status, 401);
  const stranger = await upload({}, { user: { id: ACCOUNT_ID, kind: "student" }, linkAccount: PARENT_ID });
  assert.deepEqual(await stranger.result.json(), { ok: false, error: "This link is no longer active. Ask your tutor for a new one." });
  // Not even the tutor sends work in as the student.
  const tutor = await upload({}, { user: { id: TUTOR_ID, kind: "tutor" }, linkAccount: PARENT_ID });
  assert.equal((await tutor.result.json()).ok, false);
});

test("worker: an invite goes on one account only; a link the tutor has replaced moves to whoever opens the new one", async () => {
  const OTHER = PARENT_ID;
  const claim = (options: { linkAccount?: string; linkToken?: string }) =>
    withFakeSupabase(() => handle(signedIn(`/api/s/${STUDENT_TOKEN}/claim`, { method: "POST", body: "{}" }), env), {
      user: { id: ACCOUNT_ID, kind: "student" },
      ...options,
    });
  // Another account added this very link: refused, nothing written.
  const taken = await claim({ linkAccount: OTHER });
  assert.equal(taken.result.status, 409);
  assert.deepEqual(await taken.result.json(), { ok: false, error: "This invite is already on another account. Ask your tutor for a new link." });
  assert.deepEqual(taken.sent, []);

  // Another account holds an older link of this student: the tutor invited someone else since.
  // That row goes, and this account gets the page.
  const moved = await claim({ linkAccount: OTHER, linkToken: "o".repeat(32) });
  assert.deepEqual(await moved.result.json(), { ok: true, data: { added: true } });
  assert.equal(moved.sent.length, 2);
  assert.match(moved.sent[0], new RegExp(`^DELETE /rest/v1/student_links `));
  assert.ok(moved.asked.includes(`/rest/v1/student_links?student_id=eq.${STUDENT_ID}&account_id=neq.${ACCOUNT_ID}&token=neq.${STUDENT_TOKEN}`), moved.asked.join("\n"));
  assert.match(moved.sent[1], /^POST \/rest\/v1\/student_links /);
});

test("worker: an account's home lists the requests it sent, and never the message, the contact details or a spam mark", async () => {
  for (const kind of ["parent", "student"]) {
    const answers: Record<string, string> = { new: "waiting", spam: "waiting", accepted: "added", declined: "declined" };
    for (const [status, answer] of Object.entries(answers)) {
      const { result, asked } = await withFakeSupabase(() => handle(signedIn("/api/home"), env), {
        user: { id: ACCOUNT_ID, kind },
        requestStatus: status,
      });
      const body = await result.text();
      const requests = (JSON.parse(body) as { requests: Record<string, unknown>[] }).requests;
      assert.deepEqual(requests, [
        { id: "e1", tutor: "Maria R.", slug: "maria-rossi", course: "GCSE Maths", child: "Sam", sent_at: "2026-12-08T10:00:00Z", answer },
      ], `${kind} ${status}`);
      assert.ok(asked.some((q) => q.includes(`enquiries?account_id=eq.${ACCOUNT_ID}`)), "only this account's own requests");
      assert.doesNotMatch(body, /spam|PRIVATE|algebra|sofie@|\+357|sender_key|kkkk/);
    }
  }
  // A tutor who has since unpublished keeps their name on the list, but not a link to the page.
  const unlisted = await withFakeSupabase(() => handle(signedIn("/api/home"), env), { user: { id: ACCOUNT_ID, kind: "student" }, unlisted: true });
  assert.equal((JSON.parse(await unlisted.result.text()) as { requests: { slug: unknown }[] }).requests[0].slug, null);
  for (const select of Object.values(MEMBER_REQUESTS)) assert.doesNotMatch(select, /message|email|phone|sender|account/);
});

/** The Worker sending a request, with Supabase answering as a signed-in account of `kind`. */
async function sendAs(kind: string | null, body: Record<string, unknown>) {
  const calls: { url: string; body: string }[] = [];
  const real = globalThis.fetch;
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    calls.push({ url, body: typeof init?.body === "string" ? init.body : "" });
    if (url.endsWith("/auth/v1/user"))
      return kind
        ? new Response(JSON.stringify({ id: ACCOUNT_ID, email: "sofie@example.com", user_metadata: { name: "Sofie Jansen" } }))
        : new Response("{}", { status: 401 });
    if (url.includes("/rest/v1/accounts?")) return new Response(JSON.stringify([{ kind }]));
    return new Response(JSON.stringify("sent"));
  }) as typeof fetch;
  try {
    const result = await post("/api/t/maria-georgiou/enquiries", body, {
      origin: "https://app.example",
      "cf-connecting-ip": "203.0.113.7",
      authorization: "Bearer session",
    });
    const stored = calls.find((call) => call.url.endsWith("/rpc/record_enquiry"));
    return { result: await result.json(), sent: stored ? (JSON.parse(stored.body) as Record<string, unknown>) : null };
  } finally {
    globalThis.fetch = real;
  }
}

test("worker: a request sent from a parent's or student's account carries it, with the account's own name and email", async () => {
  // Nothing filled in but the message, sent in one tap: the account is who it is from.
  const bare = { name: "", email: "", phone: "", forWhom: "me", studentName: "Sam", message: "Hello Maria, I'd like lessons for my child.", courseId: "", website: "", took: 0 };
  const parent = await sendAs("parent", { ...bare, name: "Someone Else", email: "else@example.com" });
  assert.deepEqual(parent.result, { ok: true, data: null });
  assert.equal(parent.sent?.p_name, "Sofie Jansen");
  assert.equal(parent.sent?.p_email, "sofie@example.com");
  assert.equal(parent.sent?.p_for, "child");
  assert.equal(parent.sent?.p_student, "Sam");
  assert.equal(parent.sent?.p_account, ACCOUNT_ID);
  assert.equal(parent.sent?.p_account_kind, "parent");
  assert.deepEqual(Object.keys(parent.sent ?? {}).sort(), [...ENQUIRY_FIELDS].sort());

  const student = await sendAs("student", { ...bare, forWhom: "child" });
  assert.equal(student.sent?.p_for, "me");
  assert.equal(student.sent?.p_student, null);
  assert.equal(student.sent?.p_account_kind, "student");

  // The hidden field still gives a program away, account or not: nothing is stored.
  const program = await sendAs("parent", { ...bare, website: "https://spam.example" });
  assert.deepEqual(program.result, { ok: true, data: null });
  assert.equal(program.sent, null);

  // A tutor's session, or one that has expired, writes like any visitor: the form, no account.
  for (const kind of ["tutor", null]) {
    const visitor = await sendAs(kind, { ...request, took: 9000 });
    assert.equal(visitor.sent?.p_name, "Anna Petrou");
    assert.equal(visitor.sent?.p_account, null);
    assert.equal(visitor.sent?.p_account_kind, null);
    // ... and is still held to the time a person takes.
    const hasty = await sendAs(kind, { ...request, took: 0 });
    assert.equal(hasty.sent, null);
  }
});

/* ------------------------------------------------------------------------------------------ */
/* Family: a student invites a parent, the parent accepts                                       */
/* ------------------------------------------------------------------------------------------ */

type Rows = Record<string, Record<string, unknown>[]>;
type Account = { id: string; kind: string; email: string; name: string };

/**
 * The Worker against a stand-in for Supabase that answers from `tables`, keeping to the eq, neq,
 * in and is.null filters asked for (and returning whole rows, embedded tables included).
 */
async function withTables<T>(tables: Rows, user: Account | null, run: () => Promise<T>) {
  const asked: string[] = [];
  const sent: { method: string; path: string; body: unknown }[] = [];
  const real = globalThis.fetch;
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input));
    const path = url.pathname + url.search;
    asked.push(path);
    if (url.pathname.endsWith("/auth/v1/user"))
      return user ? new Response(JSON.stringify({ id: user.id, email: user.email, user_metadata: { name: user.name } })) : new Response("{}", { status: 401 });
    const table = url.pathname.split("/").pop() ?? "";
    if (init?.method && init.method !== "GET") {
      sent.push({ method: init.method, path, body: init.body ? JSON.parse(String(init.body)) : null });
      return new Response(null, { status: 201 });
    }
    if (table === "accounts") return new Response(JSON.stringify(user ? [{ kind: user.kind }] : []));
    const rows = (tables[table] ?? []).filter((row) =>
      [...url.searchParams].every(([column, filter]) => {
        if (!(column in row)) return true;
        const [op, ...rest] = filter.split(".");
        const value = decodeURIComponent(rest.join("."));
        if (op === "eq") return String(row[column]) === value;
        if (op === "neq") return String(row[column]) !== value;
        if (op === "is") return value === "null" ? row[column] === null : true;
        if (op === "in") return value.replace(/^\(|\)$/g, "").split(",").includes(String(row[column]));
        return true;
      }),
    );
    return new Response(JSON.stringify(rows), { headers: { "content-range": `0-${rows.length}/${rows.length}` } });
  }) as typeof fetch;
  try {
    return { result: await run(), asked, sent };
  } finally {
    globalThis.fetch = real;
  }
}

const STUDENT_ACCOUNT: Account = { id: "66666666-6666-4666-8666-666666666666", kind: "student", email: "alex@example.com", name: "Alex Jansen" };
const PARENT_ACCOUNT: Account = { id: "77777777-7777-4777-8777-777777777777", kind: "parent", email: "Sofie@Example.com", name: "Sofie Jansen" };
const FAMILY_ID = "88888888-8888-4888-8888-888888888888";
const FAMILY_TOKEN = "f".repeat(32);
const familyPost = (path: string, body: unknown) => signedIn(path, { method: "POST", body: JSON.stringify(body), headers: { "content-type": "application/json" } });

test("worker: a student invites a parent by email, from their own account only", async () => {
  const invite = (user: Account | null, email: string, rows: Rows = {}) =>
    withTables(rows, user, () => handle(familyPost("/api/family/invite", { email }), env));

  const nobody = await invite(null, "sofie@example.com");
  assert.equal(nobody.result.status, 401);
  const parent = await invite(PARENT_ACCOUNT, "x@example.com");
  assert.deepEqual(await parent.result.json(), { ok: false, error: "Only a student's account invites a parent." });
  assert.deepEqual(parent.sent, []);
  const own = await invite(STUDENT_ACCOUNT, "ALEX@example.com");
  assert.deepEqual(await own.result.json(), { ok: false, error: "That is your own address. Invite your parent's." });
  const odd = await invite(STUDENT_ACCOUNT, "not an email");
  assert.equal((await odd.result.json()).ok, false);

  // A new address: one row, kept in lower case, with a fresh secret and the student's name.
  const first = await invite(STUDENT_ACCOUNT, " Sofie@Example.com ");
  const answer = await first.result.json();
  assert.equal(answer.ok, true);
  assert.match(answer.data.token, /^[A-Za-z0-9_-]{32}$/);
  assert.deepEqual(first.sent, [
    { method: "POST", path: "/rest/v1/family_links", body: { student_account: STUDENT_ACCOUNT.id, student_name: "Alex Jansen", parent_email: "sofie@example.com", token: answer.data.token } },
  ]);

  // The same address again, not yet accepted: a new secret on the same row (the old one stops working).
  const waiting = { id: FAMILY_ID, student_account: STUDENT_ACCOUNT.id, parent_email: "sofie@example.com", accepted_at: null };
  const again = await invite(STUDENT_ACCOUNT, "sofie@example.com", { family_links: [waiting] });
  assert.equal(again.sent.length, 1);
  assert.equal(again.sent[0].method, "PATCH");
  assert.equal(again.sent[0].path, `/rest/v1/family_links?id=eq.${FAMILY_ID}`);
  // Already accepted: nothing to send.
  const linked = await invite(STUDENT_ACCOUNT, "sofie@example.com", { family_links: [{ ...waiting, accepted_at: "2026-12-09T10:00:00Z" }] });
  assert.deepEqual(await linked.result.json(), { ok: false, error: "That parent is already linked to your account." });
  // At most four.
  const four = [1, 2, 3, 4].map((n) => ({ ...waiting, id: `${n}`, parent_email: `p${n}@example.com` }));
  const fifth = await invite(STUDENT_ACCOUNT, "p5@example.com", { family_links: four });
  assert.deepEqual(await fifth.result.json(), { ok: false, error: "You can invite up to 4 parents. Remove one first." });
  assert.deepEqual(fifth.sent, []);
});

test("worker: only a parent's account with the invited address accepts, deliberately, and either side can end it", async () => {
  const row = { id: FAMILY_ID, token: FAMILY_TOKEN, student_account: STUDENT_ACCOUNT.id, student_name: "Alex Jansen", parent_email: "sofie@example.com", parent_account: null as string | null };
  const tables = { family_links: [row] };

  // The accept screen: who sent it, only for the right account.
  const signedOut = await withTables(tables, null, () => handle(new Request(`https://app.example/api/family/${FAMILY_TOKEN}`), env));
  assert.equal(signedOut.result.status, 401);
  const student = await withTables(tables, STUDENT_ACCOUNT, () => handle(signedIn(`/api/family/${FAMILY_TOKEN}`), env));
  assert.equal(student.result.status, 403);
  assert.equal((await student.result.json()).error, "wrong-kind");
  const stranger = { ...PARENT_ACCOUNT, id: "99999999-9999-4999-8999-999999999999", email: "someone@example.com" };
  const wrong = await withTables(tables, stranger, () => handle(signedIn(`/api/family/${FAMILY_TOKEN}`), env));
  assert.equal(wrong.result.status, 409);
  assert.doesNotMatch(await wrong.result.text(), /Alex/, "the wrong account learns nothing of the student");
  const right = await withTables(tables, PARENT_ACCOUNT, () => handle(signedIn(`/api/family/${FAMILY_TOKEN}`), env));
  assert.deepEqual(await right.result.json(), { ok: true, data: { studentName: "Alex Jansen", accepted: false } });

  // Accepting.
  const accept = (user: Account, rows = tables) =>
    withTables(rows, user, () => handle(familyPost(`/api/family/${FAMILY_TOKEN}/accept`, {}), env));
  const byStranger = await accept(stranger);
  assert.deepEqual(await byStranger.result.json(), { ok: false, error: "This invite was sent to another email address. Sign in with that address to accept it." });
  assert.deepEqual(byStranger.sent, []);
  const byStudent = await accept({ ...STUDENT_ACCOUNT, email: "sofie@example.com" });
  assert.equal((await byStudent.result.json()).ok, false);
  assert.deepEqual(byStudent.sent, []);
  const accepted = await accept(PARENT_ACCOUNT);
  assert.deepEqual(await accepted.result.json(), { ok: true, data: null });
  assert.equal(accepted.sent.length, 1);
  assert.equal(accepted.sent[0].path, `/rest/v1/family_links?id=eq.${FAMILY_ID}&parent_account=is.null`);
  const written = accepted.sent[0].body as Record<string, unknown>;
  assert.equal(written.parent_account, PARENT_ACCOUNT.id);
  assert.equal(written.parent_name, "Sofie Jansen");
  // Taken by another parent's account already: refused.
  const taken = await accept(PARENT_ACCOUNT, { family_links: [{ ...row, parent_account: stranger.id }] });
  assert.deepEqual(await taken.result.json(), { ok: false, error: "This invite has already been accepted by another account." });

  // Ending it: only a row of the asking account's own.
  const removed = await withTables(tables, STUDENT_ACCOUNT, () => handle(familyPost("/api/family/remove", { id: FAMILY_ID }), env));
  assert.deepEqual(await removed.result.json(), { ok: true, data: null });
  assert.deepEqual(removed.sent.map((w) => [w.method, w.path]), [
    ["DELETE", `/rest/v1/family_links?id=eq.${FAMILY_ID}&or=(student_account.eq.${STUDENT_ACCOUNT.id},parent_account.eq.${STUDENT_ACCOUNT.id})`],
  ]);
  const nobody = await withTables(tables, null, () => handle(familyPost("/api/family/remove", { id: FAMILY_ID }), env));
  assert.equal(nobody.result.status, 401);
  assert.deepEqual(nobody.sent, []);
});

test("worker: a linked parent sees every page the child holds, as a parent page shows it, and never files or the child's links", async () => {
  const CHILD_STUDENT = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
  const OLD_STUDENT = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
  const OTHER_TUTOR = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
  const record = (id: string, tutor: string, token: string, current: string) => ({
    account_id: STUDENT_ACCOUNT.id,
    student_id: id,
    token,
    students: { id, tutor_id: tutor, name: "Alex Jansen", subject: "Physics", hue: 2, billing: "lesson", monthly_cents: null, student_token: current, archived_at: null },
  });
  const tables: Rows = {
    parent_links: [],
    enquiries: [],
    family_links: [
      { id: FAMILY_ID, student_account: STUDENT_ACCOUNT.id, student_name: "Alex Jansen", parent_account: PARENT_ACCOUNT.id, parent_email: "sofie@example.com" },
      // An invite to this parent's address, not accepted yet: listed to accept.
      { id: "x", token: FAMILY_TOKEN, student_account: "s2", student_name: "Emma Jansen", parent_account: null, parent_email: "sofie@example.com" },
    ],
    student_links: [
      record(CHILD_STUDENT, OTHER_TUTOR, "t".repeat(32), "t".repeat(32)),
      // A page the child's tutor has given a new link since: not shown.
      record(OLD_STUDENT, OTHER_TUTOR, "o".repeat(32), "n".repeat(32)),
      // Someone else's page: not read.
      { ...record("dddddddd-dddd-4ddd-8ddd-dddddddddddd", OTHER_TUTOR, "u".repeat(32), "u".repeat(32)), account_id: "someone-else" },
    ],
    tutors: [{ user_id: OTHER_TUTOR, name: "Ben Ortiz", currency: "EUR", payment_note: "IBAN" }],
    lessons: [{ id: "l1", student_id: CHILD_STUDENT, starts_at: "2026-12-10T16:00:00Z", minutes: 60, status: "scheduled", price_cents: 4000, charged: false }],
    transactions: [],
  };
  const { result, asked } = await withTables(tables, PARENT_ACCOUNT, () => handle(signedIn("/api/home"), env));
  const home = (await result.json()) as Record<string, unknown[]>;
  assert.deepEqual(home.children, [{ id: FAMILY_ID, name: "Alex Jansen" }]);
  assert.deepEqual(home.invites, [{ token: FAMILY_TOKEN, student_name: "Emma Jansen" }]);
  // The child's current page, with the family it came through, and not its link.
  assert.deepEqual(
    (home.students as Record<string, unknown>[]).map((s) => [s.id, s.family_id, "student_token" in s]),
    [[CHILD_STUDENT, FAMILY_ID, false]],
  );
  assert.ok(asked.some((q) => q === `/rest/v1/lessons?student_id=in.(${CHILD_STUDENT})&select=${PARENT_HOME.lessons}&order=starts_at.desc,id`), asked.join("\n"));
  assert.ok(asked.some((q) => q.startsWith(`/rest/v1/student_links?account_id=in.(${STUDENT_ACCOUNT.id})`)), "read only the linked child's pages");
  // Invites are matched to the parent's own address, in lower case.
  assert.ok(asked.some((q) => q.includes("parent_email=eq.sofie%40example.com")), asked.join("\n"));
  const text = JSON.stringify(home);
  assert.doesNotMatch(text, /tttttttt|nnnnnnnn|uuuuuuuu|materials|storage|notes/);
  for (const select of Object.values(FAMILY)) assert.doesNotMatch(select, /storage|file|notes|url|cents.*parent/);

  // Without an accepted link, nothing of the child is read.
  const before = await withTables({ ...tables, family_links: [tables.family_links[1]] }, PARENT_ACCOUNT, () => handle(signedIn("/api/home"), env));
  await before.result.json();
  assert.ok(!before.asked.some((q) => q.includes("/student_links?")), before.asked.join("\n"));

  // The student's home lists their parents, and never the parent's account.
  const theirs = await withTables(
    { student_links: [], enquiries: [], family_links: [{ id: FAMILY_ID, student_account: STUDENT_ACCOUNT.id, parent_email: "sofie@example.com", parent_name: "Sofie Jansen", accepted_at: "2026-12-09T10:00:00Z" }] },
    STUDENT_ACCOUNT,
    () => handle(signedIn("/api/home"), env),
  );
  const studentHome = (await theirs.result.json()) as { parents: unknown[] };
  assert.deepEqual(studentHome.parents, [{ id: FAMILY_ID, email: "sofie@example.com", name: "Sofie Jansen", accepted: true }]);
  assert.doesNotMatch(JSON.stringify(studentHome), new RegExp(PARENT_ACCOUNT.id));
});
