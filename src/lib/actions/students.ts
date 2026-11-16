import { z } from "zod";
import { STUDENT_HUES } from "@/lib/hues";
import { redirect, refresh } from "@/lib/live";
import { parseMoney } from "@/lib/money";
import { requireTutor } from "@/lib/session";
import { deleteObjects } from "@/lib/storage";
import { maybe, must } from "@/lib/supabase/must";
import { createClient } from "@/lib/supabase/browser";
import { dayKey } from "@/lib/time";
import { isUuid, newToken } from "@/lib/tokens";
import { safeHttpUrl } from "@/lib/urls";
import { done, fail, ok, type ActionResult } from "./result";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => v || null);

const studentInput = z.object({
  name: z.string().trim().min(1, "Give the student a name.").max(80, "Keep the name under 80 characters."),
  subject: optionalText(80),
  parentName: optionalText(80),
  parentEmail: z
    .string()
    .trim()
    .max(160)
    .refine((v) => v === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "That email address doesn't look right.")
    .transform((v) => v || null),
  parentPhone: z
    .string()
    .trim()
    .max(32)
    .refine((v) => v === "" || /^\+?[\d\s().-]{6,}$/.test(v), "Use a phone number with the country code, like +31 6 1234 5678.")
    .transform((v) => v || null),
  /** "new" for a parent of their own, or the id of an existing parent (a sibling's). */
  parentChoice: z.string().trim().max(40),
  rate: z.string().trim().max(12),
  billing: z.enum(["lesson", "month"], "Choose how you charge."),
  monthly: z.string().trim().max(12),
  /** Only sent when a student moves to a monthly fee: bill this month now, or start next month. */
  startMonth: z.string().trim().max(8),
  lessonMinutes: z.string().trim().max(4),
  meetingUrl: z.string().trim().max(500),
  notes: optionalText(4000),
});

type SupabaseServer = Awaited<ReturnType<typeof createClient>>;

/** Removes a parent that no longer has any student. */
async function dropParentIfUnused(supabase: SupabaseServer, tutorId: string, parentId: string | null) {
  if (!parentId) return;
  const { count } = await supabase
    .from("students")
    .select("id", { count: "exact", head: true })
    .eq("tutor_id", tutorId)
    .eq("parent_id", parentId);
  if ((count ?? 0) === 0) {
    await supabase.from("parents").delete().eq("id", parentId).eq("tutor_id", tutorId);
  }
}

/** Adds any monthly fee that is due now. The hourly job does the same; this just saves the wait. */
async function billMonthlyFees(supabase: SupabaseServer) {
  const { error } = await supabase.rpc("bill_my_monthly_fees");
  if (error) throw new Error(error.message);
}

function read(form: FormData) {
  const entries: Record<string, string> = {};
  for (const key of Object.keys(studentInput.shape)) entries[key] = String(form.get(key) ?? "");
  entries.billing ||= "lesson";
  return entries;
}

export async function saveStudent(
  id: string | null,
  form: FormData,
): Promise<ActionResult<{ id: string }>> {
  const tutor = await requireTutor();
  const parsed = studentInput.safeParse(read(form));
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const input = parsed.data;

  let rateCents: number | null = null;
  if (input.rate) {
    rateCents = parseMoney(input.rate);
    if (rateCents === null) return fail("Enter the hourly rate as a number, like 45 or 45.50.");
  }

  let monthlyCents: number | null = null;
  if (input.billing === "month") {
    monthlyCents = parseMoney(input.monthly);
    if (monthlyCents === null || monthlyCents <= 0)
      return fail("Enter the monthly fee as a number above zero, like 160 or 160.50.");
  }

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
  const contact = { name: input.parentName, email: input.parentEmail, phone: input.parentPhone };

  const current = id && isUuid(id)
    ? maybe(
        await supabase
          .from("students")
          .select("id, parent_id, billing")
          .eq("id", id)
          .eq("tutor_id", tutor.userId)
          .maybeSingle(),
      )
    : null;
  if (id && !current) return fail("That student no longer exists.");

  // Every student has a parent record, so there is always a parent page to send. Choosing an
  // existing parent links siblings; the contact details typed here update that parent.
  let parentId: string;
  if (isUuid(input.parentChoice)) {
    const updated = must(
      await supabase
        .from("parents")
        .update(contact)
        .eq("id", input.parentChoice)
        .eq("tutor_id", tutor.userId)
        .select("id"),
    );
    if (updated.length === 0) return fail("That parent no longer exists. Choose another.");
    parentId = updated[0].id;
  } else {
    const created = must(
      await supabase
        .from("parents")
        .insert({ ...contact, tutor_id: tutor.userId, portal_token: newToken() })
        .select("id")
        .single(),
    );
    parentId = created.id;
  }

  // Moving onto a monthly fee: "this month" leaves the month unbilled so the fee is added now;
  // "next month" marks this month as done so the first fee comes on the 1st.
  const startsMonthly = input.billing === "month" && current?.billing !== "month";
  const thisMonth = `${dayKey(new Date(), tutor.timezone).slice(0, 7)}-01`;
  const values = {
    name: input.name,
    subject: input.subject,
    parent_id: parentId,
    billing: input.billing,
    monthly_cents: monthlyCents,
    ...(startsMonthly ? { billed_through: input.startMonth === "next" ? thisMonth : null } : {}),
    rate_cents: rateCents,
    lesson_minutes: lessonMinutes,
    meeting_url: meetingUrl,
    notes: input.notes,
  };

  if (current) {
    must(
      await supabase
        .from("students")
        .update(values)
        .eq("id", current.id)
        .eq("tutor_id", tutor.userId)
        .select("id"),
    );
    if (current.parent_id !== parentId) await dropParentIfUnused(supabase, tutor.userId, current.parent_id);
    if (startsMonthly) await billMonthlyFees(supabase);
    refresh();
    return ok({ id: current.id });
  }

  // Give the new student the colour used least so far.
  const existing = must(await supabase.from("students").select("hue").eq("tutor_id", tutor.userId));
  const used = new Map<number, number>();
  for (const s of existing) used.set(s.hue, (used.get(s.hue) ?? 0) + 1);
  let hue = 0;
  for (let i = 0; i < STUDENT_HUES.length; i++) {
    if ((used.get(i) ?? 0) < (used.get(hue) ?? 0)) hue = i;
  }

  const created = must(
    await supabase
      .from("students")
      .insert({ ...values, hue, tutor_id: tutor.userId, student_token: newToken() })
      .select("id")
      .single(),
  );
  if (startsMonthly) await billMonthlyFees(supabase);
  refresh();
  return ok({ id: created.id });
}

export async function setStudentArchived(id: string, archived: boolean): Promise<ActionResult> {
  const tutor = await requireTutor();
  if (!isUuid(id)) return fail("That student no longer exists.");
  const supabase = await createClient();
  must(
    await supabase
      .from("students")
      .update({ archived_at: archived ? new Date().toISOString() : null })
      .eq("id", id)
      .eq("tutor_id", tutor.userId)
      .select("id"),
  );
  refresh();
  return done();
}

/** Makes a new link to the student's own page. The old one stops working at once. */
export async function rotateStudentLink(id: string): Promise<ActionResult> {
  const tutor = await requireTutor();
  if (!isUuid(id)) return fail("That student no longer exists.");
  const supabase = await createClient();
  must(
    await supabase
      .from("students")
      .update({ student_token: newToken() })
      .eq("id", id)
      .eq("tutor_id", tutor.userId)
      .select("id"),
  );
  refresh();
  return done();
}

/** Makes a new link to the parent's page, for all their children. The old one stops working. */
export async function rotateParentLink(parentId: string): Promise<ActionResult> {
  const tutor = await requireTutor();
  if (!isUuid(parentId)) return fail("That parent no longer exists.");
  const supabase = await createClient();
  must(
    await supabase
      .from("parents")
      .update({ portal_token: newToken() })
      .eq("id", parentId)
      .eq("tutor_id", tutor.userId)
      .select("id"),
  );
  refresh();
  return done();
}

/** Removes the student with every lesson, file and payment. There is no undo. */
export async function deleteStudent(id: string): Promise<ActionResult> {
  const tutor = await requireTutor();
  if (!isUuid(id)) return fail("That student no longer exists.");
  const supabase = await createClient();
  const files = must(
    await supabase
      .from("materials")
      .select("storage_key")
      .eq("student_id", id)
      .eq("tutor_id", tutor.userId)
      .not("storage_key", "is", null),
  );
  const deleted = must(
    await supabase
      .from("students")
      .delete()
      .eq("id", id)
      .eq("tutor_id", tutor.userId)
      .select("id, parent_id"),
  );
  if (deleted.length === 0) return fail("That student no longer exists.");
  await dropParentIfUnused(supabase, tutor.userId, deleted[0].parent_id);
  await deleteObjects(files.map((f) => f.storage_key!)).catch(() => undefined);
  return redirect("/students");
}
