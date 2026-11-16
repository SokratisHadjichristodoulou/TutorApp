import { z } from "zod";
import { leastUsedHue } from "@/lib/groups";
import { STUDENT_HUES } from "@/lib/hues";
import { redirect, refresh } from "@/lib/live";
import { parseMoney } from "@/lib/money";
import { requireTutor } from "@/lib/session";
import { deleteObjects } from "@/lib/storage";
import { maybe, must } from "@/lib/supabase/must";
import { createClient } from "@/lib/supabase/browser";
import { addDays, isValidDay, zonedToUtc } from "@/lib/time";
import { isUuid } from "@/lib/tokens";
import { safeHttpUrl } from "@/lib/urls";
import { overlapCount, timePattern } from "./lessons";
import { done, fail, ok, type ActionResult } from "./result";

/**
 * Groups: several students taught together. A group lesson is written as one lesson per student,
 * sharing a `group_session_id`, at the same price for each. That is what puts it on every
 * student's page with the group's meeting link, and on every parent's bill.
 */

const field = (form: FormData, key: string) => String(form.get(key) ?? "");
const MAX_MEMBERS = 40;

const groupInput = z.object({
  name: z.string().trim().min(1, "Give the group a name.").max(80, "Keep the name under 80 characters."),
  subject: z
    .string()
    .trim()
    .max(80)
    .transform((v) => v || null),
  price: z.string().trim().min(1, "Enter what each student pays for one lesson.").max(12),
  lessonMinutes: z.string().trim().max(4),
  meetingUrl: z.string().trim().max(500),
  members: z
    .array(z.uuid())
    .min(1, "Choose at least one student.")
    .max(MAX_MEMBERS, `A group can have up to ${MAX_MEMBERS} students.`),
});

/** Lessons of the group that have not started yet and are not logged: they follow the group. */
const upcoming = (supabase: Awaited<ReturnType<typeof createClient>>, tutorId: string, groupId: string) =>
  supabase
    .from("lessons")
    .select("*")
    .eq("tutor_id", tutorId)
    .eq("group_id", groupId)
    .eq("status", "scheduled")
    .gt("starts_at", new Date().toISOString())
    .order("starts_at");

export async function saveGroup(id: string | null, form: FormData): Promise<ActionResult<{ id: string }>> {
  const tutor = await requireTutor();
  const parsed = groupInput.safeParse({
    name: field(form, "name"),
    subject: field(form, "subject"),
    price: field(form, "price"),
    lessonMinutes: field(form, "lessonMinutes"),
    meetingUrl: field(form, "meetingUrl"),
    members: [...new Set(form.getAll("member").map(String))],
  });
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const input = parsed.data;

  const priceCents = parseMoney(input.price);
  if (priceCents === null) return fail("Enter the price as a number, like 25 or 25.50.");

  let lessonMinutes: number | null = null;
  if (input.lessonMinutes) {
    lessonMinutes = Number(input.lessonMinutes);
    if (!Number.isInteger(lessonMinutes) || lessonMinutes < 10 || lessonMinutes > 480)
      return fail("Lesson length must be between 10 and 480 minutes.");
  }

  let meetingUrl: string | null = null;
  if (input.meetingUrl) {
    meetingUrl = safeHttpUrl(input.meetingUrl);
    if (!meetingUrl) return fail("The meeting link must be a web address, like https://meet.google.com/abc.");
  }

  const supabase = await createClient();
  const students = must(
    await supabase
      .from("students")
      .select("id")
      .eq("tutor_id", tutor.userId)
      .is("archived_at", null)
      .in("id", input.members),
  );
  if (students.length !== input.members.length) return fail("One of those students no longer exists. Reload and try again.");

  const values = {
    name: input.name,
    subject: input.subject,
    price_cents: priceCents,
    lesson_minutes: lessonMinutes,
    meeting_url: meetingUrl,
  };

  if (!id) {
    const hues = must(await supabase.from("groups").select("hue").eq("tutor_id", tutor.userId));
    const created = must(
      await supabase
        .from("groups")
        .insert({
          ...values,
          tutor_id: tutor.userId,
          hue: leastUsedHue(hues.map((g) => g.hue), STUDENT_HUES.length),
        })
        .select("id")
        .single(),
    );
    must(
      await supabase
        .from("group_members")
        .insert(input.members.map((studentId) => ({ group_id: created.id, student_id: studentId, tutor_id: tutor.userId })))
        .select("group_id"),
    );
    refresh();
    return ok({ id: created.id });
  }

  if (!isUuid(id)) return fail("That group no longer exists.");
  const before = maybe(
    await supabase.from("groups").select("*").eq("id", id).eq("tutor_id", tutor.userId).maybeSingle(),
  );
  if (!before) return fail("That group no longer exists.");
  must(await supabase.from("groups").update(values).eq("id", id).eq("tutor_id", tutor.userId).select("id"));

  const current = must(
    await supabase.from("group_members").select("student_id").eq("group_id", id).eq("tutor_id", tutor.userId),
  ).map((m) => m.student_id);
  const added = input.members.filter((s) => !current.includes(s));
  const removed = current.filter((s) => !input.members.includes(s));

  if (removed.length > 0) {
    must(
      await supabase
        .from("group_members")
        .delete()
        .eq("group_id", id)
        .eq("tutor_id", tutor.userId)
        .in("student_id", removed)
        .select("group_id"),
    );
    // A student who leaves keeps the lessons they had, but not the ones still to come.
    must(
      await supabase
        .from("lessons")
        .delete()
        .eq("tutor_id", tutor.userId)
        .eq("group_id", id)
        .eq("status", "scheduled")
        .gt("starts_at", new Date().toISOString())
        .in("student_id", removed)
        .select("id"),
    );
  }
  if (added.length > 0) {
    must(
      await supabase
        .from("group_members")
        .insert(added.map((studentId) => ({ group_id: id, student_id: studentId, tutor_id: tutor.userId })))
        .select("group_id"),
    );
  }

  // The group's lessons still to come follow the group: a new link or price reaches every
  // student's page, and a new student joins each of them.
  const linkChanged = (before.meeting_url ?? null) !== meetingUrl;
  const priceChanged = before.price_cents !== priceCents;
  if (linkChanged || priceChanged) {
    const change: { meeting_url?: string | null; price_cents?: number } = {};
    if (linkChanged) change.meeting_url = meetingUrl;
    if (priceChanged) change.price_cents = priceCents;
    must(
      await supabase
        .from("lessons")
        .update(change)
        .eq("tutor_id", tutor.userId)
        .eq("group_id", id)
        .eq("status", "scheduled")
        .gt("starts_at", new Date().toISOString())
        .select("id"),
    );
  }
  if (added.length > 0) {
    const rows = must(await upcoming(supabase, tutor.userId, id));
    const sessions = new Map<string, (typeof rows)[number]>();
    for (const row of rows) if (row.group_session_id && !sessions.has(row.group_session_id)) sessions.set(row.group_session_id, row);
    const copies = [...sessions.values()].flatMap((lead) =>
      added.map((studentId) => ({
        tutor_id: tutor.userId,
        student_id: studentId,
        starts_at: lead.starts_at,
        ends_at: lead.ends_at,
        minutes: lead.minutes,
        topic: lead.topic,
        meeting_url: lead.meeting_url,
        price_cents: lead.price_cents,
        series_id: lead.series_id,
        group_id: id,
        group_session_id: lead.group_session_id,
      })),
    );
    if (copies.length > 0) must(await supabase.from("lessons").insert(copies).select("id"));
  }

  refresh();
  return ok({ id });
}

/**
 * Removes the group and the lessons it has still to come. Lessons already given stay on each
 * student's record and bill.
 */
export async function deleteGroup(id: string): Promise<ActionResult> {
  const tutor = await requireTutor();
  if (!isUuid(id)) return fail("That group no longer exists.");
  const supabase = await createClient();
  // The group's materials go with it; their files are removed from storage once the rows are.
  const files = must(
    await supabase
      .from("materials")
      .select("storage_key")
      .eq("tutor_id", tutor.userId)
      .eq("group_id", id)
      .not("storage_key", "is", null),
  );
  must(
    await supabase
      .from("lessons")
      .delete()
      .eq("tutor_id", tutor.userId)
      .eq("group_id", id)
      .eq("status", "scheduled")
      .gt("starts_at", new Date().toISOString())
      .select("id"),
  );
  const deleted = must(await supabase.from("groups").delete().eq("id", id).eq("tutor_id", tutor.userId).select("id"));
  if (deleted.length === 0) return fail("That group no longer exists.");
  await deleteObjects(files.map((f) => f.storage_key!)).catch(() => undefined);
  return redirect("/students");
}

const scheduleInput = z.object({
  groupId: z.uuid("Choose a group."),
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

/** Adds a lesson for every student of the group, once or every week for `repeatWeeks` weeks. */
export async function createGroupLessons(
  form: FormData,
): Promise<ActionResult<{ created: number; students: number; overlaps: number }>> {
  const tutor = await requireTutor();
  const parsed = scheduleInput.safeParse({
    groupId: field(form, "groupId"),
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
  const group = maybe(
    await supabase
      .from("groups")
      .select("id, price_cents")
      .eq("id", input.groupId)
      .eq("tutor_id", tutor.userId)
      .maybeSingle(),
  );
  if (!group) return fail("That group no longer exists.");
  const memberIds = must(
    await supabase.from("group_members").select("student_id").eq("group_id", group.id).eq("tutor_id", tutor.userId),
  ).map((m) => m.student_id);
  const members =
    memberIds.length === 0
      ? []
      : must(
          await supabase
            .from("students")
            .select("id")
            .eq("tutor_id", tutor.userId)
            .is("archived_at", null)
            .in("id", memberIds),
        );
  if (members.length === 0) return fail("This group has no students yet. Add them to the group first.");

  let priceCents = group.price_cents;
  if (input.price) {
    const parsedPrice = parseMoney(input.price);
    if (parsedPrice === null) return fail("Enter the price as a number, like 25 or 25.50.");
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
    const sessionId = crypto.randomUUID();
    return members.map((student) => ({
      tutor_id: tutor.userId,
      student_id: student.id,
      starts_at: startsAt.toISOString(),
      ends_at: new Date(startsAt.getTime() + input.minutes * 60_000).toISOString(),
      minutes: input.minutes,
      topic: input.topic || null,
      meeting_url: meetingUrl,
      price_cents: priceCents,
      series_id: seriesId,
      group_id: group.id,
      group_session_id: sessionId,
    }));
  }).flat();

  const overlaps = await overlapCount(tutor.userId, new Date(rows[0].starts_at), input.minutes);
  must(await supabase.from("lessons").insert(rows).select("id"));
  refresh();
  return ok({ created: input.repeatWeeks, students: members.length, overlaps });
}

/** Every student's row of one group lesson, checked to be this tutor's. */
async function sessionRows(sessionId: string, tutorId: string) {
  if (!isUuid(sessionId)) return [];
  const supabase = await createClient();
  return must(
    await supabase
      .from("lessons")
      .select("id, starts_at, series_id, status")
      .eq("tutor_id", tutorId)
      .eq("group_session_id", sessionId),
  );
}

const logInput = z.object({
  status: z.enum(["completed", "cancelled"]),
  summary: z.string().trim().max(4000),
  homework: z.string().trim().max(4000),
  privateNotes: z.string().trim().max(4000),
  price: z.string().trim().max(12),
});

/**
 * Records a group lesson: what was covered (every student and parent in the group sees it), and
 * for each student whether they came and whether they are charged.
 * Form: status, summary, homework, privateNotes, price, and per student row
 * `came:<lessonId>` and `charged:<lessonId>` set to "yes" or "no".
 */
export async function logGroupLesson(sessionId: string, form: FormData): Promise<ActionResult> {
  const tutor = await requireTutor();
  const parsed = logInput.safeParse({
    status: field(form, "status"),
    summary: field(form, "summary"),
    homework: field(form, "homework"),
    privateNotes: field(form, "privateNotes"),
    price: field(form, "price"),
  });
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const input = parsed.data;

  const rows = await sessionRows(sessionId, tutor.userId);
  if (rows.length === 0) return fail("That lesson no longer exists.");

  let priceCents: number | null = null;
  if (input.price) {
    priceCents = parseMoney(input.price);
    if (priceCents === null) return fail("Enter the price as a number, like 25 or 25.50.");
  }

  const supabase = await createClient();
  const shared: { summary: string | null; homework: string | null; private_notes: string | null; price_cents?: number } = {
    summary: input.summary || null,
    homework: input.status === "completed" ? input.homework || null : null,
    private_notes: input.privateNotes || null,
  };
  if (priceCents !== null) shared.price_cents = priceCents;
  must(
    await supabase
      .from("lessons")
      .update(shared)
      .eq("tutor_id", tutor.userId)
      .eq("group_session_id", sessionId)
      .select("id"),
  );

  // One write per outcome: who came, who missed it, and whether each is charged.
  const outcomes = new Map<string, string[]>();
  for (const row of rows) {
    const came = input.status === "completed" && field(form, `came:${row.id}`) !== "no";
    const status = input.status === "cancelled" ? "cancelled" : came ? "completed" : "missed";
    const charged = field(form, `charged:${row.id}`) === "yes";
    const key = `${status}:${charged}`;
    outcomes.set(key, [...(outcomes.get(key) ?? []), row.id]);
  }
  for (const [key, ids] of outcomes) {
    const [status, charged] = key.split(":");
    must(
      await supabase
        .from("lessons")
        .update({ status: status as "completed" | "missed" | "cancelled", charged: charged === "true" })
        .eq("tutor_id", tutor.userId)
        .in("id", ids)
        .select("id"),
    );
  }

  refresh();
  return done();
}

/**
 * One tap from the "to log" queue: everyone came, notes can follow. Each student is charged,
 * except those on a monthly fee, which already covers it.
 */
export async function markGroupLessonDone(sessionId: string): Promise<ActionResult> {
  const tutor = await requireTutor();
  if (!isUuid(sessionId)) return fail("That lesson no longer exists.");
  const supabase = await createClient();
  const rows = must(
    await supabase
      .from("lessons")
      .select("id, student_id")
      .eq("tutor_id", tutor.userId)
      .eq("group_session_id", sessionId)
      .eq("status", "scheduled"),
  );
  if (rows.length === 0) return fail("That lesson was already logged.");
  const monthly = new Set(
    must(
      await supabase
        .from("students")
        .select("id")
        .eq("tutor_id", tutor.userId)
        .eq("billing", "month")
        .in("id", rows.map((r) => r.student_id)),
    ).map((s) => s.id),
  );
  const updated: { id: string }[] = [];
  for (const charged of [true, false]) {
    const ids = rows.filter((r) => monthly.has(r.student_id) !== charged).map((r) => r.id);
    if (ids.length === 0) continue;
    updated.push(
      ...must(
        await supabase
          .from("lessons")
          .update({ status: "completed", charged })
          .eq("tutor_id", tutor.userId)
          .eq("status", "scheduled")
          .in("id", ids)
          .select("id"),
      ),
    );
  }
  if (updated.length === 0) return fail("That lesson was already logged.");
  refresh();
  return done();
}

/** Puts a logged group lesson back to "scheduled" for everyone, and removes the charges. */
export async function reopenGroupLesson(sessionId: string): Promise<ActionResult> {
  const tutor = await requireTutor();
  if (!isUuid(sessionId)) return fail("That lesson no longer exists.");
  const supabase = await createClient();
  must(
    await supabase
      .from("lessons")
      .update({ status: "scheduled", charged: false })
      .eq("tutor_id", tutor.userId)
      .eq("group_session_id", sessionId)
      .select("id"),
  );
  refresh();
  return done();
}

/** Deletes a group lesson for every student in it, and with "following" the rest of its series. */
export async function deleteGroupLesson(
  sessionId: string,
  scope: "one" | "following",
): Promise<ActionResult<{ deleted: number }>> {
  const tutor = await requireTutor();
  const rows = await sessionRows(sessionId, tutor.userId);
  if (rows.length === 0) return fail("That lesson no longer exists.");
  const supabase = await createClient();
  must(
    await supabase
      .from("lessons")
      .delete()
      .eq("tutor_id", tutor.userId)
      .eq("group_session_id", sessionId)
      .select("id"),
  );
  let deleted = 1;
  const lead = rows[0];
  if (scope === "following" && lead.series_id) {
    const later = must(
      await supabase
        .from("lessons")
        .delete()
        .eq("tutor_id", tutor.userId)
        .eq("series_id", lead.series_id)
        .eq("status", "scheduled")
        .gt("starts_at", lead.starts_at)
        .select("starts_at"),
    );
    deleted += new Set(later.map((row) => row.starts_at)).size;
  }
  refresh();
  return ok({ deleted });
}
