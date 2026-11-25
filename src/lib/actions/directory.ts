import { z } from "zod";
import { isSlug, LANGUAGES, MAX_COURSES } from "@/lib/directory";
import { refresh } from "@/lib/live";
import { parseMoney } from "@/lib/money";
import { requireTutor } from "@/lib/session";
import { maybe, must } from "@/lib/supabase/must";
import { createClient } from "@/lib/supabase/browser";
import { isUuid } from "@/lib/tokens";
import { done, fail, ok, type ActionResult } from "./result";

/**
 * What a tutor can change about their public profile, their courses and the requests visitors
 * send. Like every other change, these run in the browser with the tutor's own session; row
 * level security and the column grants in the database are what hold the rules (a tutor cannot
 * approve themselves, set their photo by hand or create a request).
 */

const optionalText = (max: number, message: string) =>
  z
    .string()
    .trim()
    .max(max, message)
    .transform((v) => v || null);

const profileInput = z.object({
  displayName: z.string().trim().min(1, "Enter the name students will see.").max(80, "Keep the name under 80 characters."),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .refine(isSlug, "The address can use small letters, numbers and dashes, 3 to 40 in all, like maria-georgiou."),
  headline: optionalText(120, "Keep the headline under 120 characters."),
  about: optionalText(2000, "Keep the text about you under 2000 characters."),
  languages: z.array(z.enum(LANGUAGES)).max(8, "Choose up to 8 languages."),
  online: z.boolean(),
  inPerson: z.boolean(),
  city: optionalText(80, "Keep the place under 80 characters."),
  showTimezone: z.boolean(),
});

/** Creates the profile on the first save, and updates it after that. Saving never publishes. */
export async function saveProfile(form: FormData): Promise<ActionResult> {
  const tutor = await requireTutor();
  const parsed = profileInput.safeParse({
    displayName: String(form.get("displayName") ?? ""),
    slug: String(form.get("slug") ?? ""),
    headline: String(form.get("headline") ?? ""),
    about: String(form.get("about") ?? ""),
    languages: form.getAll("languages").map(String),
    online: form.get("online") === "on",
    inPerson: form.get("inPerson") === "on",
    city: String(form.get("city") ?? ""),
    showTimezone: form.get("showTimezone") === "on",
  });
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const input = parsed.data;
  if (!input.online && !input.inPerson) return fail("Choose how you teach: online, in person, or both.");
  if (input.inPerson && !input.city) return fail("Say where you teach in person: a town or an area.");

  const values = {
    slug: input.slug,
    display_name: input.displayName,
    headline: input.headline,
    about: input.about,
    languages: input.languages,
    online: input.online,
    in_person: input.inPerson,
    city: input.inPerson ? input.city : null,
    show_timezone: input.showTimezone,
  };
  const supabase = createClient();
  const existing = maybe(
    await supabase.from("tutor_profiles").select("tutor_id").eq("tutor_id", tutor.userId).maybeSingle(),
  );
  const { error } = existing
    ? await supabase.from("tutor_profiles").update(values).eq("tutor_id", tutor.userId)
    : await supabase.from("tutor_profiles").insert({ ...values, tutor_id: tutor.userId });
  // 23505: the address belongs to another tutor.
  if (error?.code === "23505") return fail("That address is taken. Try another, like your name with your subject.");
  if (error) throw new Error(error.message);
  refresh();
  return done();
}

/**
 * Publishes the profile, or takes all of it down at once. A published profile shows in the
 * search once the site owner has approved the tutor.
 */
export async function setPublished(published: boolean): Promise<ActionResult<{ approved: boolean }>> {
  const tutor = await requireTutor();
  const supabase = createClient();
  if (published) {
    const { count } = await supabase
      .from("tutor_courses")
      .select("id", { count: "exact", head: true })
      .eq("tutor_id", tutor.userId)
      .eq("hidden", false);
    if ((count ?? 0) === 0) return fail("Add a course first: it is what students search for.");
  }
  const rows = must(
    await supabase
      .from("tutor_profiles")
      .update({ published })
      .eq("tutor_id", tutor.userId)
      .select("approved_at"),
  );
  if (rows.length === 0) return fail("Save your profile first.");
  refresh();
  return ok({ approved: rows[0].approved_at !== null });
}

const courseInput = z.object({
  title: z.string().trim().min(1, "Give the course a title.").max(120, "Keep the title under 120 characters."),
  subject: z.string().trim().min(1, "Enter the subject, like Maths or French.").max(60, "Keep the subject under 60 characters."),
  level: optionalText(60, "Keep the level under 60 characters."),
  format: z.enum(["one_to_one", "group", "either"], "Choose one to one, group or either."),
  minutes: z.string().trim().max(4),
  price: z.string().trim().max(12),
  description: optionalText(600, "Keep the description under 600 characters."),
});

export async function saveCourse(id: string | null, form: FormData): Promise<ActionResult> {
  const tutor = await requireTutor();
  const parsed = courseInput.safeParse({
    title: String(form.get("title") ?? ""),
    subject: String(form.get("subject") ?? ""),
    level: String(form.get("level") ?? ""),
    format: String(form.get("format") ?? "one_to_one"),
    minutes: String(form.get("minutes") ?? ""),
    price: String(form.get("price") ?? ""),
    description: String(form.get("description") ?? ""),
  });
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const input = parsed.data;

  let minutes: number | null = null;
  if (input.minutes) {
    minutes = Number(input.minutes);
    if (!Number.isInteger(minutes) || minutes < 10 || minutes > 480)
      return fail("Lesson length must be between 10 and 480 minutes.");
  }
  let priceCents: number | null = null;
  if (input.price) {
    priceCents = parseMoney(input.price);
    if (priceCents === null) return fail("Enter the price of one lesson as a number, like 40 or 40.50.");
  }

  const values = {
    title: input.title,
    subject: input.subject,
    level: input.level,
    format: input.format,
    minutes,
    price_cents: priceCents,
    description: input.description,
  };
  const supabase = createClient();
  if (id) {
    if (!isUuid(id)) return fail("That course no longer exists.");
    const updated = must(
      await supabase.from("tutor_courses").update(values).eq("id", id).eq("tutor_id", tutor.userId).select("id"),
    );
    if (updated.length === 0) return fail("That course no longer exists.");
  } else {
    const existing = must(
      await supabase.from("tutor_courses").select("position").eq("tutor_id", tutor.userId),
    );
    if (existing.length >= MAX_COURSES) return fail(`A profile can list up to ${MAX_COURSES} courses.`);
    const position = existing.reduce((last, course) => Math.max(last, course.position), -1) + 1;
    const { error } = await supabase.from("tutor_courses").insert({ ...values, position, tutor_id: tutor.userId });
    // 23503: there is no profile row yet for the course to belong to.
    if (error?.code === "23503") return fail("Save your profile first.");
    if (error) throw new Error(error.message);
  }
  refresh();
  return done();
}

export async function deleteCourse(id: string): Promise<ActionResult> {
  const tutor = await requireTutor();
  if (!isUuid(id)) return fail("That course no longer exists.");
  must(await createClient().from("tutor_courses").delete().eq("id", id).eq("tutor_id", tutor.userId).select("id"));
  refresh();
  return done();
}

/** Leaves a course off the public page, or puts it back. */
export async function setCourseHidden(id: string, hidden: boolean): Promise<ActionResult> {
  const tutor = await requireTutor();
  if (!isUuid(id)) return fail("That course no longer exists.");
  must(
    await createClient().from("tutor_courses").update({ hidden }).eq("id", id).eq("tutor_id", tutor.userId).select("id"),
  );
  refresh();
  return done();
}

/** Moves a course one place up or down the list, which is the order the public page shows. */
export async function moveCourse(id: string, direction: "up" | "down"): Promise<ActionResult> {
  const tutor = await requireTutor();
  const supabase = createClient();
  const courses = must(
    await supabase
      .from("tutor_courses")
      .select("id, position")
      .eq("tutor_id", tutor.userId)
      .order("position")
      .order("created_at"),
  );
  const from = courses.findIndex((course) => course.id === id);
  const to = direction === "up" ? from - 1 : from + 1;
  if (from < 0 || to < 0 || to >= courses.length) return done();
  const order = courses.map((course) => course.id);
  [order[from], order[to]] = [order[to], order[from]];
  // Positions are rewritten from the list, so ties left by older rows sort themselves out.
  for (const [position, courseId] of order.entries()) {
    if (courses.find((course) => course.id === courseId)?.position === position) continue;
    must(
      await supabase.from("tutor_courses").update({ position }).eq("id", courseId).eq("tutor_id", tutor.userId).select("id"),
    );
  }
  refresh();
  return done();
}

/** Declines a request, marks it as spam (which also blocks that sender), or puts it back as new. */
export async function answerEnquiry(id: string, status: "declined" | "spam" | "new"): Promise<ActionResult> {
  const tutor = await requireTutor();
  if (!isUuid(id)) return fail("That request no longer exists.");
  const updated = must(
    await createClient()
      .from("enquiries")
      .update({ status, ...(status === "new" ? { student_id: null } : {}) })
      .eq("id", id)
      .eq("tutor_id", tutor.userId)
      .select("id"),
  );
  if (updated.length === 0) return fail("That request no longer exists.");
  refresh();
  return done();
}

/** The request became a student: mark it accepted and remember which student. */
export async function acceptEnquiry(id: string, studentId: string): Promise<ActionResult> {
  const tutor = await requireTutor();
  if (!isUuid(id) || !isUuid(studentId)) return fail("That request no longer exists.");
  const updated = must(
    await createClient()
      .from("enquiries")
      .update({ status: "accepted", student_id: studentId })
      .eq("id", id)
      .eq("tutor_id", tutor.userId)
      .select("id"),
  );
  if (updated.length === 0) return fail("That request no longer exists.");
  refresh();
  return done();
}

export async function deleteEnquiry(id: string): Promise<ActionResult> {
  const tutor = await requireTutor();
  if (!isUuid(id)) return fail("That request no longer exists.");
  must(await createClient().from("enquiries").delete().eq("id", id).eq("tutor_id", tutor.userId).select("id"));
  refresh();
  return done();
}
