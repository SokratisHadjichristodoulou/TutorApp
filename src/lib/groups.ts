import type { Lesson, LessonStatus } from "@/lib/db/schema";

/**
 * A group lesson is stored as one lesson per student, all sharing `groupSessionId`, so each
 * student's page and each parent's balance work as they do for a one-to-one lesson. The tutor's
 * lists show it once: these turn the rows back into one entry. No browser or database here, so it
 * is unit-tested (tests/unit.test.ts).
 */

type Named = { studentName: string; studentHue: number };

export type SessionMember = {
  lessonId: string;
  studentId: string;
  name: string;
  hue: number;
  status: LessonStatus;
  charged: boolean;
};

export type Session = {
  /** Null once the group itself has been deleted; its past lessons stay on the record. */
  groupId: string | null;
  name: string;
  hue: number;
  sessionId: string;
  members: SessionMember[];
};

export type Combined<T> = T & { session: Session | null };

/** Where a group lesson stands as a whole: unlogged while any student's row is unlogged. */
export function sessionStatus(statuses: LessonStatus[]): LessonStatus {
  if (statuses.length === 0 || statuses.includes("scheduled")) return "scheduled";
  if (statuses.includes("completed")) return "completed";
  if (statuses.includes("missed")) return "missed";
  return "cancelled";
}

/**
 * The rows of a list with each group lesson's rows replaced by one entry, where the first of them
 * was. The entry carries the shared details (time, topic, notes, price) and every student's row.
 */
export function combineSessions<T extends Lesson & Named>(
  rows: T[],
  groups: Map<string, { name: string; hue: number }>,
): Combined<T>[] {
  const bySession = new Map<string, T[]>();
  for (const row of rows) {
    if (!row.groupSessionId) continue;
    const list = bySession.get(row.groupSessionId);
    if (list) list.push(row);
    else bySession.set(row.groupSessionId, [row]);
  }

  const out: Combined<T>[] = [];
  const placed = new Set<string>();
  for (const row of rows) {
    const sessionId = row.groupSessionId;
    if (!sessionId) {
      out.push({ ...row, session: null });
      continue;
    }
    if (placed.has(sessionId)) continue;
    placed.add(sessionId);
    // In id order, so the same group lesson is led by the same row whichever list it came from.
    const list = bySession.get(sessionId)!.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
    // The notes and price come from a row that was logged as taught, when there is one.
    const lead = list.find((r) => r.status === "completed") ?? list.find((r) => r.status === "scheduled") ?? list[0];
    const group = lead.groupId ? groups.get(lead.groupId) : undefined;
    const name = group?.name ?? "Group lesson";
    const hue = group?.hue ?? lead.studentHue;
    out.push({
      ...lead,
      status: sessionStatus(list.map((r) => r.status)),
      charged: list.some((r) => r.charged),
      studentName: name,
      studentHue: hue,
      session: {
        groupId: lead.groupId,
        name,
        hue,
        sessionId,
        members: list
          .map((r) => ({
            lessonId: r.id,
            studentId: r.studentId,
            name: r.studentName,
            hue: r.studentHue,
            status: r.status,
            charged: r.charged,
          }))
          .sort((a, b) => a.name.localeCompare(b.name)),
      },
    });
  }
  return out;
}

/** The colour wheel index used least so far, for a new student or group. */
export function leastUsedHue(used: number[], count: number): number {
  const tally = new Map<number, number>();
  for (const hue of used) tally.set(hue, (tally.get(hue) ?? 0) + 1);
  let best = 0;
  for (let i = 0; i < count; i++) {
    if ((tally.get(i) ?? 0) < (tally.get(best) ?? 0)) best = i;
  }
  return best;
}
