import { z } from "zod";
import { refresh } from "@/lib/live";
import { lessonPrice, parseMoney } from "@/lib/money";
import { requireTutor } from "@/lib/session";
import { maybe, must } from "@/lib/supabase/must";
import { createClient } from "@/lib/supabase/browser";
import { addDays, dayKey, isValidDay, zonedToUtc } from "@/lib/time";
import { isUuid } from "@/lib/tokens";
import { safeHttpUrl } from "@/lib/urls";
import { done, fail, ok, type ActionResult } from "./result";

export const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;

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

const endOf = (start: Date, minutes: number) => new Date(start.getTime() + minutes * 60_000);

export async function overlapCount(tutorId: string, start: Date, minutes: number, ignoreId?: string) {
  const supabase = await createClient();
  let query = supabase
    .from("lessons")
    .select("id", { count: "exact", head: true })
    .eq("tutor_id", tutorId)
    .eq("status", "scheduled")
    .lt("starts_at", endOf(start, minutes).toISOString())
    .gt("ends_at", start.toISOString());
  if (ignoreId) query = query.neq("id", ignoreId);
  const { count } = await query;
  return count ?? 0;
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

  const supabase = await createClient();
  const student = maybe(
    await supabase
      .from("students")
      .select("id, rate_cents")
      .eq("id", input.studentId)
      .eq("tutor_id", tutor.userId)
      .maybeSingle(),
  );
  if (!student) return fail("That student no longer exists.");

  let priceCents = lessonPrice(student.rate_cents ?? tutor.rateCents, input.minutes);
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

  const seriesId = input.repeatWeeks > 1 ? crypto.randomUUID() : null;
  const rows = Array.from({ length: input.repeatWeeks }, (_, week) => {
    // Same wall-clock time each week, so a clock change does not move the lesson.
    const startsAt = zonedToUtc(addDays(input.day, week * 7), input.time, tutor.timezone);
    return {
      tutor_id: tutor.userId,
      student_id: student.id,
      starts_at: startsAt.toISOString(),
      ends_at: endOf(startsAt, input.minutes).toISOString(),
      minutes: input.minutes,
      topic: input.topic || null,
      meeting_url: meetingUrl,
      price_cents: priceCents,
      series_id: seriesId,
    };
  });

  const overlaps = await overlapCount(tutor.userId, new Date(rows[0].starts_at), input.minutes);
  must(await supabase.from("lessons").insert(rows).select("id"));
  refresh();
  return ok({ created: rows.length, overlaps });
}

const editInput = scheduleInput.omit({ studentId: true, repeatWeeks: true }).extend({
  scope: z.enum(["one", "following"]),
});

/** Changes when a lesson happens (and its topic, link and price). */
export async function updateLesson(id: string, form: FormData): Promise<ActionResult> {
  const tutor = await requireTutor();
  if (!isUuid(id)) return fail("That lesson no longer exists.");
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

  const supabase = await createClient();
  const lesson = maybe(
    await supabase
      .from("lessons")
      .select("id, starts_at, price_cents, series_id, group_session_id")
      .eq("id", id)
      .eq("tutor_id", tutor.userId)
      .maybeSingle(),
  );
  if (!lesson) return fail("That lesson no longer exists.");

  const priceCents = input.price ? parseMoney(input.price) : lesson.price_cents;
  if (priceCents === null) return fail("Enter the price as a number, like 45 or 45.50.");

  let meetingUrl: string | null = null;
  if (input.meetingUrl) {
    meetingUrl = safeHttpUrl(input.meetingUrl);
    if (!meetingUrl) return fail("The meeting link must be a web address, like https://meet.google.com/abc.");
  }

  const shared = {
    minutes: input.minutes,
    topic: input.topic || null,
    meeting_url: meetingUrl,
    price_cents: priceCents,
  };
  const startsAt = zonedToUtc(input.day, input.time, tutor.timezone);

  // The rest of the series is read before anything moves: a lesson moved later than its old
  // time must not be found again among "the following" and moved a second time.
  const later =
    input.scope === "following" && lesson.series_id
      ? must(
          await supabase
            .from("lessons")
            .select("id, starts_at, group_session_id")
            .eq("tutor_id", tutor.userId)
            .eq("series_id", lesson.series_id)
            .eq("status", "scheduled")
            .gt("starts_at", lesson.starts_at),
        )
      : [];

  // A group lesson happens once for everyone in it: its time, topic, link and price are shared.
  let thisLesson = supabase
    .from("lessons")
    .update({ ...shared, starts_at: startsAt.toISOString() })
    .eq("tutor_id", tutor.userId);
  thisLesson = lesson.group_session_id
    ? thisLesson.eq("group_session_id", lesson.group_session_id)
    : thisLesson.eq("id", lesson.id);
  must(await thisLesson.select("id"));

  if (later.length > 0) {
    // Move every later lesson in the series by the same number of days, to the same clock time:
    // one change per week, covering every student's row of a group lesson.
    const previousDay = dayKey(new Date(lesson.starts_at), tutor.timezone);
    const dayShift = Math.round(
      (Date.parse(`${input.day}T12:00:00Z`) - Date.parse(`${previousDay}T12:00:00Z`)) / 86_400_000,
    );
    const weeks = new Map<string, { startsAt: string; ids: string[] }>();
    for (const next of later) {
      const key = next.group_session_id ?? next.id;
      const week = weeks.get(key) ?? { startsAt: next.starts_at, ids: [] };
      week.ids.push(next.id);
      weeks.set(key, week);
    }
    for (const week of weeks.values()) {
      const day = addDays(dayKey(new Date(week.startsAt), tutor.timezone), dayShift);
      must(
        await supabase
          .from("lessons")
          .update({ ...shared, starts_at: zonedToUtc(day, input.time, tutor.timezone).toISOString() })
          .eq("tutor_id", tutor.userId)
          .in("id", week.ids)
          .select("id"),
      );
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

/** Records what happened in a lesson. This is what the parent sees and what creates the charge. */
export async function logLesson(id: string, form: FormData): Promise<ActionResult> {
  const tutor = await requireTutor();
  if (!isUuid(id)) return fail("That lesson no longer exists.");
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

  const supabase = await createClient();
  const lesson = maybe(
    await supabase
      .from("lessons")
      .select("id, price_cents")
      .eq("id", id)
      .eq("tutor_id", tutor.userId)
      .maybeSingle(),
  );
  if (!lesson) return fail("That lesson no longer exists.");

  const priceCents = input.price ? parseMoney(input.price) : lesson.price_cents;
  if (priceCents === null) return fail("Enter the price as a number, like 45 or 45.50.");

  must(
    await supabase
      .from("lessons")
      .update({
        status: input.status,
        summary: input.summary || null,
        homework: input.homework || null,
        private_notes: input.privateNotes || null,
        charged: input.charged === "yes",
        price_cents: priceCents,
      })
      .eq("id", lesson.id)
      .eq("tutor_id", tutor.userId)
      .select("id"),
  );

  refresh();
  return done();
}

/**
 * One tap from the "to log" queue: the lesson happened, notes can follow later. It is charged
 * unless the student is on a monthly fee, which already covers it.
 */
export async function markLessonDone(id: string): Promise<ActionResult> {
  const tutor = await requireTutor();
  if (!isUuid(id)) return fail("That lesson no longer exists.");
  const supabase = await createClient();
  const lesson = maybe(
    await supabase
      .from("lessons")
      .select("student_id")
      .eq("id", id)
      .eq("tutor_id", tutor.userId)
      .maybeSingle(),
  );
  if (!lesson) return fail("That lesson no longer exists.");
  const student = maybe(
    await supabase
      .from("students")
      .select("billing")
      .eq("id", lesson.student_id)
      .eq("tutor_id", tutor.userId)
      .maybeSingle(),
  );
  const updated = must(
    await supabase
      .from("lessons")
      .update({ status: "completed", charged: student?.billing !== "month" })
      .eq("id", id)
      .eq("tutor_id", tutor.userId)
      .eq("status", "scheduled")
      .select("id"),
  );
  if (updated.length === 0) return fail("That lesson was already logged.");
  refresh();
  return done();
}

/** Puts a logged lesson back to "scheduled" and removes its charge. */
export async function reopenLesson(id: string): Promise<ActionResult> {
  const tutor = await requireTutor();
  if (!isUuid(id)) return fail("That lesson no longer exists.");
  const supabase = await createClient();
  must(
    await supabase
      .from("lessons")
      .update({ status: "scheduled", charged: false })
      .eq("id", id)
      .eq("tutor_id", tutor.userId)
      .select("id"),
  );
  refresh();
  return done();
}

export async function deleteLesson(
  id: string,
  scope: "one" | "following",
): Promise<ActionResult<{ deleted: number }>> {
  const tutor = await requireTutor();
  if (!isUuid(id)) return fail("That lesson no longer exists.");
  const supabase = await createClient();
  const lesson = maybe(
    await supabase
      .from("lessons")
      .select("id, student_id, starts_at, series_id")
      .eq("id", id)
      .eq("tutor_id", tutor.userId)
      .maybeSingle(),
  );
  if (!lesson) return fail("That lesson no longer exists.");

  let deleted = must(
    await supabase.from("lessons").delete().eq("id", lesson.id).eq("tutor_id", tutor.userId).select("id"),
  ).length;

  if (scope === "following" && lesson.series_id) {
    // Only this student's: in a group's series the other students keep their lessons.
    deleted += must(
      await supabase
        .from("lessons")
        .delete()
        .eq("tutor_id", tutor.userId)
        .eq("series_id", lesson.series_id)
        .eq("student_id", lesson.student_id)
        .eq("status", "scheduled")
        .gte("starts_at", lesson.starts_at)
        .select("id"),
    ).length;
  }
  refresh();
  return ok({ deleted });
}
