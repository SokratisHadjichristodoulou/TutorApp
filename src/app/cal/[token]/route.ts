import { and, asc, eq, gte } from "drizzle-orm";
import { db } from "@/lib/db";
import { lessons, students, tutors } from "@/lib/db/schema";
import { buildCalendar, type IcsEvent } from "@/lib/ics";

const headers = {
  "Content-Type": "text/calendar; charset=utf-8",
  "Cache-Control": "private, max-age=300",
};

/**
 * A subscribable calendar. The secret is either a tutor's calendar token (all their lessons) or a
 * family link token (that student's lessons).
 */
export async function GET(_request: Request, { params }: { params: Promise<{ token: string }> }) {
  const token = (await params).token.replace(/\.ics$/i, "");
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(token)) return new Response("Not found", { status: 404 });

  const since = new Date(Date.now() - 60 * 86_400_000);

  const [tutor] = await db.select().from(tutors).where(eq(tutors.calendarToken, token)).limit(1);
  if (tutor) {
    const rows = await db
      .select({ lesson: lessons, studentName: students.name, studentLink: students.meetingUrl })
      .from(lessons)
      .innerJoin(students, eq(lessons.studentId, students.id))
      .where(and(eq(lessons.tutorId, tutor.userId), gte(lessons.startsAt, since)))
      .orderBy(asc(lessons.startsAt));
    const events: IcsEvent[] = rows.map(({ lesson, studentName, studentLink }) => ({
      uid: lesson.id,
      start: lesson.startsAt,
      minutes: lesson.minutes,
      title: `${studentName}${lesson.topic ? `: ${lesson.topic}` : ""}`,
      url: lesson.meetingUrl ?? studentLink ?? tutor.meetingUrl,
      cancelled: lesson.status === "cancelled",
      updatedAt: lesson.updatedAt,
    }));
    return new Response(buildCalendar("Lessons", events), { headers });
  }

  const [family] = await db
    .select({ student: students, tutor: tutors })
    .from(students)
    .innerJoin(tutors, eq(students.tutorId, tutors.userId))
    .where(eq(students.portalToken, token))
    .limit(1);
  if (!family || family.student.archivedAt) return new Response("Not found", { status: 404 });

  const rows = await db
    .select()
    .from(lessons)
    .where(and(eq(lessons.studentId, family.student.id), gte(lessons.startsAt, since)))
    .orderBy(asc(lessons.startsAt));
  const events: IcsEvent[] = rows.map((lesson) => ({
    uid: lesson.id,
    start: lesson.startsAt,
    minutes: lesson.minutes,
    title: `${family.student.name}'s lesson with ${family.tutor.name}`,
    description: lesson.topic ?? undefined,
    url: lesson.meetingUrl ?? family.student.meetingUrl ?? family.tutor.meetingUrl,
    cancelled: lesson.status === "cancelled",
    updatedAt: lesson.updatedAt,
  }));
  return new Response(buildCalendar(`${family.student.name}'s lessons`, events), { headers });
}
