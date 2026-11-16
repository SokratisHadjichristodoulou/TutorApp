import type { GroupLite, LessonLite, StudentLite, WorkspaceData } from "@/components/workspace/types";
import type { Lesson, Parent, Student, Tutor } from "@/lib/db/schema";
import type { Session } from "@/lib/groups";
import { dayKey, fmtDayShort, minutesOfDay, timeKey } from "@/lib/time";
import { appOrigin } from "@/lib/urls";
import { listGroups, listParents, listStudents, type GroupWithMembers } from "./queries";

export function toStudentLite(
  student: Student,
  tutor: Tutor,
  origin: string,
  parent?: Parent | null,
  siblingNames: string[] = [],
): StudentLite {
  return {
    id: student.id,
    name: student.name,
    hue: student.hue,
    subject: student.subject,
    rateCents: student.rateCents ?? tutor.rateCents,
    billing: student.billing,
    lessonMinutes: student.lessonMinutes ?? tutor.lessonMinutes,
    meetingUrl: student.meetingUrl ?? tutor.meetingUrl,
    parentId: parent?.id ?? null,
    parentName: parent?.name ?? null,
    parentEmail: parent?.email ?? null,
    parentPhone: parent?.phone ?? null,
    parentUrl: parent ? `${origin}/p/${parent.portalToken}` : null,
    studentUrl: `${origin}/s/${student.studentToken}`,
    siblingNames,
  };
}

/** Students as the browser needs them, each with their parent and the siblings who share it. */
export function toStudentLites(
  students: Student[],
  parents: Parent[],
  tutor: Tutor,
  origin: string,
): StudentLite[] {
  const parentById = new Map(parents.map((p) => [p.id, p]));
  return students.map((student) =>
    toStudentLite(
      student,
      tutor,
      origin,
      student.parentId ? parentById.get(student.parentId) : null,
      students
        .filter((other) => other.id !== student.id && other.parentId && other.parentId === student.parentId)
        .map((other) => other.name),
    ),
  );
}

/** The parents a tutor can pick when adding a brother or sister, each with their children. */
export function parentOptions(parents: Parent[], students: Student[]) {
  return parents
    .map((parent) => ({
      id: parent.id,
      name: parent.name,
      email: parent.email,
      phone: parent.phone,
      studentNames: students.filter((s) => s.parentId === parent.id).map((s) => s.name),
    }))
    .sort((a, b) => (a.name ?? a.studentNames[0] ?? "").localeCompare(b.name ?? b.studentNames[0] ?? ""));
}

export function toGroupLite(group: GroupWithMembers, tutor: Tutor, active: Student[]): GroupLite {
  const members = active.filter((s) => group.memberIds.includes(s.id));
  return {
    id: group.id,
    name: group.name,
    hue: group.hue,
    subject: group.subject,
    priceCents: group.priceCents,
    lessonMinutes: group.lessonMinutes ?? tutor.lessonMinutes,
    meetingUrl: group.meetingUrl ?? tutor.meetingUrl,
    memberIds: members.map((s) => s.id),
  };
}

export function toLessonLite(
  lesson: Lesson & { studentName: string; studentHue: number; session?: Session | null },
  tutor: Tutor,
  now: Date,
  fallbackMeetingUrl?: string | null,
  /** Group names by id, to label a group lesson shown as one student's row. */
  groupNames?: Map<string, { name: string }>,
): LessonLite {
  const end = new Date(lesson.startsAt.getTime() + lesson.minutes * 60_000);
  const day = dayKey(lesson.startsAt, tutor.timezone);
  const session = lesson.session ?? null;
  return {
    id: lesson.id,
    studentId: lesson.studentId,
    studentName: lesson.studentName,
    studentHue: lesson.studentHue,
    startsAt: lesson.startsAt.toISOString(),
    day,
    time: timeKey(lesson.startsAt, tutor.timezone),
    endTime: timeKey(end, tutor.timezone),
    minutes: lesson.minutes,
    status: lesson.status,
    topic: lesson.topic,
    summary: lesson.summary,
    homework: lesson.homework,
    privateNotes: lesson.privateNotes,
    priceCents: lesson.priceCents,
    charged: lesson.charged,
    meetingUrl: lesson.meetingUrl ?? fallbackMeetingUrl ?? null,
    inSeries: lesson.seriesId !== null,
    group: session
      ? { id: session.groupId, name: session.name, sessionId: session.sessionId }
      : lesson.groupSessionId
        ? {
            id: lesson.groupId,
            name: (lesson.groupId && groupNames?.get(lesson.groupId)?.name) || "Group lesson",
            sessionId: lesson.groupSessionId,
          }
        : null,
    members: session ? session.members : null,
    ended: end.getTime() <= now.getTime(),
    dateLabel: fmtDayShort(day, dayKey(now, tutor.timezone)),
  };
}

/** Everything the dialogs (new lesson, log, payment, share) need on any tutor page. */
export async function workspaceData(tutor: Tutor, now: Date): Promise<WorkspaceData> {
  const [students, parents, groups, origin] = await Promise.all([
    listStudents(tutor.userId),
    listParents(tutor.userId),
    listGroups(tutor.userId),
    appOrigin(),
  ]);
  const minutes = minutesOfDay(now, tutor.timezone);
  const slot = Math.min(Math.ceil((minutes + 1) / 30) * 30, 23 * 60 + 30);
  return {
    tutorName: tutor.name,
    currency: tutor.currency,
    timezone: tutor.timezone,
    today: dayKey(now, tutor.timezone),
    nextSlot: `${String(Math.floor(slot / 60)).padStart(2, "0")}:${String(slot % 60).padStart(2, "0")}`,
    paymentNote: tutor.paymentNote,
    students: toStudentLites(students, parents, tutor, origin),
    groups: groups.map((g) => toGroupLite(g, tutor, students)),
  };
}
