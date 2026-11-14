"use server";

import { randomUUID } from "node:crypto";
import { and, eq, gte, gt, lt, ne, sql } from "drizzle-orm";
import { refresh } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { lessons, students } from "@/lib/db/schema";
import { lessonPrice, parseMoney } from "@/lib/money";
import { requireTutor } from "@/lib/session";
import { addDays, dayKey, isValidDay, timeKey, zonedToUtc } from "@/lib/time";
import { safeHttpUrl } from "@/lib/urls";
import { done, fail, ok, type ActionResult } from "./result";

const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;

const scheduleInput = z.object({
  studentId: z.uuid("Choose a student."),
  day: z.string().refine(isValidDay, "Choose a date."),
  time: z.string().regex(timePattern, "Choose a start time."),
  minutes: z.coerce
    .number()
    .int()
    .min(10, "A lesson is at least 10 minutes.")
    .max(480, "A lesson is at most 8 hours."),
  repeatWeeks: z.coerce.number().int().min(1).max(52),
  topic: z.string().trim().max(160),
  meetingUrl: z.string().trim().max(500),
  price: z.string().trim().max(12),
});

function field(form: FormData, key: string): string {
  return String(form.get(key) ?? "");
}

async function overlapCount(tutorId: string, start: Date, minutes: number, ignoreId?: string) {
  const end = new Date(start.getTime() + minutes * 60_000);
  const rows = await db
    .select({ id: lessons.id })
    .from(lessons)
    .where(
      and(
        eq(lessons.tutorId, tutorId),
        eq(lessons.status, "scheduled"),
        lt(lessons.startsAt, end),
        sql`${lessons.startsAt} + (${lessons.minutes} * interval '1 minute') > ${start.toISOString()}::timestamptz`,
        ignoreId ? ne(lessons.id, ignoreId) : undefined,
      ),
    );
  return rows.length;
}

/** Adds one lesson, or the same slot every week for `repeatWeeks` weeks. */
export async function createLessons(
  form: FormData,
): Promise<ActionResult<{ created: number; overlaps: number }>> {
  const tutor = await requireTutor();
  const parsed = scheduleInput.safeParse({
    studentId: field(form, "studentId"),
    day: field(form, "day"),
    time: field(form, "time"),
    minutes: field(form, "minutes"),
    repeatWeeks: field(form, "repeatWeeks") || "1",
    topic: field(form, "topic"),
    meetingUrl: field(form, "meetingUrl"),
    price: field(form, "price"),
  });
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const input = parsed.data;

  const [student] = await db
    .select()
    .from(students)
    .where(and(eq(students.id, input.studentId), eq(students.tutorId, tutor.userId)))
    .limit(1);
  if (!student) return fail("That student no longer exists.");

  let priceCents = lessonPrice(student.rateCents ?? tutor.rateCents, input.minutes);
  if (input.price) {
    const parsedPrice = parseMoney(input.price);
    if (parsedPrice === null) return fail("Enter the price as a number, like 45 or 45.50.");
    priceCents = parsedPrice;
  }

  let meetingUrl: string | null = null;
  if (input.meetingUrl) {
    meetingUrl = safeHttpUrl(input.meetingUrl);
    if (!meetingUrl) return fail("The meeting link must be a web address, like https://meet.google.com/abc.");
  }

  const seriesId = input.repeatWeeks > 1 ? randomUUID() : null;
  const rows = Array.from({ length: input.repeatWeeks }, (_, week) => ({
    tutorId: tutor.userId,
    studentId: student.id,
    // Same wall-clock time each week, so a clock change does not move the lesson.
    startsAt: zonedToUtc(addDays(input.day, week * 7), input.time, tutor.timezone),
    minutes: input.minutes,
    topic: input.topic || null,
    meetingUrl,
    priceCents,
    seriesId,
  }));

  const overlaps = await overlapCount(tutor.userId, rows[0].startsAt, input.minutes);
  await db.insert(lessons).values(rows);
  refresh();
  return ok({ created: rows.length, overlaps });
}

const editInput = scheduleInput.omit({ studentId: true, repeatWeeks: true }).extend({
  scope: z.enum(["one", "following"]),
});

/** Changes when a lesson happens (and its topic, link and price). */
export async function updateLesson(id: string, form: FormData): Promise<ActionResult> {
  const tutor = await requireTutor();
  const parsed = editInput.safeParse({
    day: field(form, "day"),
    time: field(form, "time"),
    minutes: field(form, "minutes"),
    topic: field(form, "topic"),
    meetingUrl: field(form, "meetingUrl"),
    price: field(form, "price"),
    scope: field(form, "scope") || "one",
  });
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const input = parsed.data;

  const [lesson] = await db
    .select()
    .from(lessons)
    .where(and(eq(lessons.id, id), eq(lessons.tutorId, tutor.userId)))
    .limit(1);
  if (!lesson) return fail("That lesson no longer exists.");

  const priceCents = input.price ? parseMoney(input.price) : lesson.priceCents;
  if (priceCents === null) return fail("Enter the price as a number, like 45 or 45.50.");

  let meetingUrl: string | null = null;
  if (input.meetingUrl) {
    meetingUrl = safeHttpUrl(input.meetingUrl);
    if (!meetingUrl) return fail("The meeting link must be a web address, like https://meet.google.com/abc.");
  }

  const startsAt = zonedToUtc(input.day, input.time, tutor.timezone);
  const shared = {
    minutes: input.minutes,
    topic: input.topic || null,
    meetingUrl,
    priceCents,
    updatedAt: new Date(),
  };

  await db.update(lessons).set({ ...shared, startsAt }).where(eq(lessons.id, lesson.id));

  if (input.scope === "following" && lesson.seriesId) {
    // Move every later lesson in the series by the same number of days, to the same clock time.
    const dayShift = Math.round(
      (Date.parse(`${input.day}T12:00:00Z`) -
        Date.parse(`${dayKey(lesson.startsAt, tutor.timezone)}T12:00:00Z`)) /
        86_400_000,
    );
    const later = await db
      .select({ id: lessons.id, startsAt: lessons.startsAt })
      .from(lessons)
      .where(
        and(
          eq(lessons.tutorId, tutor.userId),
          eq(lessons.seriesId, lesson.seriesId),
          eq(lessons.status, "scheduled"),
          gt(lessons.startsAt, lesson.startsAt),
        ),
      );
    for (const next of later) {
      const day = addDays(dayKey(next.startsAt, tutor.timezone), dayShift);
      await db
        .update(lessons)
        .set({ ...shared, startsAt: zonedToUtc(day, input.time, tutor.timezone) })
        .where(eq(lessons.id, next.id));
    }
  }

  refresh();
  return done();
}

const logInput = z.object({
  status: z.enum(["completed", "missed", "cancelled"]),
  summary: z.string().trim().max(4000),
  homework: z.string().trim().max(4000),
  privateNotes: z.string().trim().max(4000),
  charged: z.enum(["yes", "no"]),
  price: z.string().trim().max(12),
});

/** Records what happened in a lesson. This is what the family sees and what creates the charge. */
export async function logLesson(id: string, form: FormData): Promise<ActionResult> {
  const tutor = await requireTutor();
  const parsed = logInput.safeParse({
    status: field(form, "status"),
    summary: field(form, "summary"),
    homework: field(form, "homework"),
    privateNotes: field(form, "privateNotes"),
    charged: field(form, "charged") || "no",
    price: field(form, "price"),
  });
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const input = parsed.data;

  const [lesson] = await db
    .select()
    .from(lessons)
    .where(and(eq(lessons.id, id), eq(lessons.tutorId, tutor.userId)))
    .limit(1);
  if (!lesson) return fail("That lesson no longer exists.");

  const priceCents = input.price ? parseMoney(input.price) : lesson.priceCents;
  if (priceCents === null) return fail("Enter the price as a number, like 45 or 45.50.");

  await db
    .update(lessons)
    .set({
      status: input.status,
      summary: input.summary || null,
      homework: input.homework || null,
      privateNotes: input.privateNotes || null,
      charged: input.charged === "yes",
      priceCents,
      updatedAt: new Date(),
    })
    .where(eq(lessons.id, lesson.id));

  refresh();
  return done();
}

/** One tap from the "to log" queue: the lesson happened, charge it, notes can follow later. */
export async function markLessonDone(id: string): Promise<ActionResult> {
  const tutor = await requireTutor();
  const [updated] = await db
    .update(lessons)
    .set({ status: "completed", charged: true, updatedAt: new Date() })
    .where(
      and(eq(lessons.id, id), eq(lessons.tutorId, tutor.userId), eq(lessons.status, "scheduled")),
    )
    .returning({ id: lessons.id });
  if (!updated) return fail("That lesson was already logged.");
  refresh();
  return done();
}

/** Puts a logged lesson back to "scheduled" and removes its charge. */
export async function reopenLesson(id: string): Promise<ActionResult> {
  const tutor = await requireTutor();
  await db
    .update(lessons)
    .set({ status: "scheduled", charged: false, updatedAt: new Date() })
    .where(and(eq(lessons.id, id), eq(lessons.tutorId, tutor.userId)));
  refresh();
  return done();
}

export async function deleteLesson(
  id: string,
  scope: "one" | "following",
): Promise<ActionResult<{ deleted: number }>> {
  const tutor = await requireTutor();
  const [lesson] = await db
    .select()
    .from(lessons)
    .where(and(eq(lessons.id, id), eq(lessons.tutorId, tutor.userId)))
    .limit(1);
  if (!lesson) return fail("That lesson no longer exists.");

  let deleted = 1;
  await db.delete(lessons).where(eq(lessons.id, lesson.id));
  if (scope === "following" && lesson.seriesId) {
    const removed = await db
      .delete(lessons)
      .where(
        and(
          eq(lessons.tutorId, tutor.userId),
          eq(lessons.seriesId, lesson.seriesId),
          eq(lessons.status, "scheduled"),
          gte(lessons.startsAt, lesson.startsAt),
        ),
      )
      .returning({ id: lessons.id });
    deleted += removed.length;
  }
  refresh();
  return ok({ deleted });
}

/** Used by the editor to prefill the form in the tutor's time zone. */
export async function lessonFormDefaults(id: string): Promise<
  ActionResult<{ day: string; time: string }>
> {
  const tutor = await requireTutor();
  const [lesson] = await db
    .select({ startsAt: lessons.startsAt })
    .from(lessons)
    .where(and(eq(lessons.id, id), eq(lessons.tutorId, tutor.userId)))
    .limit(1);
  if (!lesson) return fail("That lesson no longer exists.");
  return ok({
    day: dayKey(lesson.startsAt, tutor.timezone),
    time: timeKey(lesson.startsAt, tutor.timezone),
  });
}
