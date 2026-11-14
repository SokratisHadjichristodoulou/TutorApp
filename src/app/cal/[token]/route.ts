import { buildCalendar, type IcsEvent } from "@/lib/ics";
import { createAdminClient } from "@/lib/supabase/admin";
import { maybe, must } from "@/lib/supabase/must";
import { isToken } from "@/lib/tokens";

const headers = {
  "Content-Type": "text/calendar; charset=utf-8",
  "Cache-Control": "private, max-age=300",
};

/**
 * A subscribable calendar. The secret is one of three: a tutor's calendar token (all their
 * lessons), a parent's link token (the lessons of all their children) or a student's link token
 * (their own lessons). No account is involved, so this reads with the service role and scopes
 * every query to the owner of the secret.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ token: string }> }) {
  const token = (await params).token.replace(/\.ics$/i, "");
  if (!isToken(token)) return new Response("Not found", { status: 404 });

  const admin = createAdminClient();
  const since = new Date(Date.now() - 60 * 86_400_000).toISOString();

  const tutor = maybe(await admin.from("tutors").select("*").eq("calendar_token", token).maybeSingle());
  if (tutor) {
    const [lessons, students] = await Promise.all([
      admin
        .from("lessons")
        .select("*")
        .eq("tutor_id", tutor.user_id)
        .gte("starts_at", since)
        .order("starts_at")
        .limit(1000),
      admin.from("students").select("id, name, meeting_url").eq("tutor_id", tutor.user_id),
    ]);
    const byId = new Map(must(students).map((s) => [s.id, s]));
    const events: IcsEvent[] = must(lessons).map((lesson) => {
      const student = byId.get(lesson.student_id);
      return {
        uid: lesson.id,
        start: new Date(lesson.starts_at),
        minutes: lesson.minutes,
        title: `${student?.name ?? "Lesson"}${lesson.topic ? `: ${lesson.topic}` : ""}`,
        url: lesson.meeting_url ?? student?.meeting_url ?? tutor.meeting_url,
        cancelled: lesson.status === "cancelled",
        updatedAt: new Date(lesson.updated_at),
      };
    });
    return new Response(buildCalendar("Lessons", events), { headers });
  }

  // A parent's link covers every child of theirs; a student's link covers that student.
  const parent = maybe(await admin.from("parents").select("id, tutor_id").eq("portal_token", token).maybeSingle());
  const students = parent
    ? must(
        await admin.from("students").select("*").eq("parent_id", parent.id).is("archived_at", null).order("name"),
      )
    : must(await admin.from("students").select("*").eq("student_token", token).is("archived_at", null));
  if (students.length === 0) return new Response("Not found", { status: 404 });
  const owner = maybe(
    await admin.from("tutors").select("name, meeting_url").eq("user_id", students[0].tutor_id).maybeSingle(),
  );
  if (!owner) return new Response("Not found", { status: 404 });

  const byId = new Map(students.map((s) => [s.id, s]));
  const lessons = must(
    await admin
      .from("lessons")
      .select("*")
      .in("student_id", students.map((s) => s.id))
      .gte("starts_at", since)
      .order("starts_at")
      .limit(1000),
  );
  const events: IcsEvent[] = lessons.map((lesson) => {
    const student = byId.get(lesson.student_id)!;
    return {
      uid: lesson.id,
      start: new Date(lesson.starts_at),
      minutes: lesson.minutes,
      title: `${student.name}'s lesson with ${owner.name}`,
      description: lesson.topic ?? undefined,
      url: lesson.meeting_url ?? student.meeting_url ?? owner.meeting_url,
      cancelled: lesson.status === "cancelled",
      updatedAt: new Date(lesson.updated_at),
    };
  });
  const title = students.length === 1 ? `${students[0].name}'s lessons` : `Lessons with ${owner.name}`;
  return new Response(buildCalendar(title, events), { headers });
}
