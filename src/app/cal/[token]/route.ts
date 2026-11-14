import { buildCalendar, type IcsEvent } from "@/lib/ics";
import { createAdminClient } from "@/lib/supabase/admin";
import { maybe, must } from "@/lib/supabase/must";
import { isToken } from "@/lib/tokens";

const headers = {
  "Content-Type": "text/calendar; charset=utf-8",
  "Cache-Control": "private, max-age=300",
};

/**
 * A subscribable calendar. The secret is either a tutor's calendar token (all their lessons) or a
 * family link token (that student's lessons). No account is involved, so this reads with the
 * service role and scopes every query to the owner of the secret.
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

  const student = maybe(await admin.from("students").select("*").eq("portal_token", token).maybeSingle());
  if (!student || student.archived_at) return new Response("Not found", { status: 404 });
  const owner = maybe(
    await admin.from("tutors").select("name, meeting_url").eq("user_id", student.tutor_id).maybeSingle(),
  );
  if (!owner) return new Response("Not found", { status: 404 });

  const lessons = must(
    await admin
      .from("lessons")
      .select("*")
      .eq("student_id", student.id)
      .gte("starts_at", since)
      .order("starts_at")
      .limit(1000),
  );
  const events: IcsEvent[] = lessons.map((lesson) => ({
    uid: lesson.id,
    start: new Date(lesson.starts_at),
    minutes: lesson.minutes,
    title: `${student.name}'s lesson with ${owner.name}`,
    description: lesson.topic ?? undefined,
    url: lesson.meeting_url ?? student.meeting_url ?? owner.meeting_url,
    cancelled: lesson.status === "cancelled",
    updatedAt: new Date(lesson.updated_at),
  }));
  return new Response(buildCalendar(`${student.name}'s lessons`, events), { headers });
}
