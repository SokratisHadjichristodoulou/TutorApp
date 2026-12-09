import type { HomeParentPage } from "@/lib/data/portal";
import { buildLedger } from "@/lib/ledger";

/**
 * A parent's home, worked out from every tutor's page they added: what each tutor is owed, the
 * next lessons across all of them, and each child's latest homework and lesson from each tutor.
 * No browser APIs here, so it is unit-tested.
 */

export type HomeTutor = {
  token: string;
  parentId: string;
  tutorName: string;
  currency: string;
  paymentNote: string | null;
  childNames: string[];
  /** What this tutor is owed, across the children they teach. */
  dueCents: number;
  /** Paid in advance with this tutor. */
  creditCents: number;
  everCharged: boolean;
  unpaidLessons: number;
  unpaidMonths: number;
};

export type HomeLesson = {
  id: string;
  startsAt: Date;
  minutes: number;
  child: string;
  hue: number;
  tutorName: string;
  subject: string | null;
  groupName: string | null;
  topic: string | null;
};

export type HomeChildTutor = {
  token: string;
  tutorName: string;
  subject: string | null;
  homework: { text: string; setAt: Date } | null;
  last: { at: Date; topic: string | null; summary: string | null } | null;
  next: Date | null;
};

export type HomeChild = { name: string; hue: number; tutors: HomeChildTutor[] };

export type HomeSummary = { tutors: HomeTutor[]; coming: HomeLesson[]; children: HomeChild[] };

/** Children are the same child across tutors when their names match, ignoring case and spaces. */
const sameName = (name: string) => name.trim().replace(/\s+/g, " ").toLowerCase();

export function summarizeHome(pages: HomeParentPage[], now: Date, comingLimit = 6): HomeSummary {
  const nowMs = now.getTime();
  const tutors: HomeTutor[] = [];
  const coming: HomeLesson[] = [];
  const byChild = new Map<string, HomeChild>();

  for (const page of pages) {
    let due = 0;
    let credit = 0;
    let everCharged = false;
    let unpaidLessons = 0;
    let unpaidMonths = 0;
    for (const { student, lessons, transactions } of page.children) {
      const ledger = buildLedger(lessons, transactions);
      due += Math.max(ledger.balanceCents, 0);
      credit += Math.max(-ledger.balanceCents, 0);
      everCharged ||= ledger.chargedCents > 0;
      unpaidLessons += ledger.unpaidLessons;
      unpaidMonths += ledger.unpaidMonths;

      const upcoming = lessons
        .filter((l) => l.status === "scheduled" && l.startsAt.getTime() + l.minutes * 60_000 > nowMs)
        .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
      for (const lesson of upcoming) {
        coming.push({
          id: lesson.id,
          startsAt: lesson.startsAt,
          minutes: lesson.minutes,
          child: student.name,
          hue: student.hue,
          tutorName: page.tutor.name,
          subject: student.subject,
          groupName: lesson.groupName,
          topic: lesson.topic,
        });
      }
      // Lessons come newest first; the record is what has been given.
      const given = lessons
        .filter((l) => l.status === "completed")
        .sort((a, b) => b.startsAt.getTime() - a.startsAt.getTime());
      const withHomework = given.find((l) => l.homework);
      const key = sameName(student.name);
      const child = byChild.get(key) ?? { name: student.name.trim().replace(/\s+/g, " "), hue: student.hue, tutors: [] };
      child.tutors.push({
        token: page.token,
        tutorName: page.tutor.name,
        subject: student.subject,
        homework: withHomework?.homework ? { text: withHomework.homework, setAt: withHomework.startsAt } : null,
        last: given[0] ? { at: given[0].startsAt, topic: given[0].topic, summary: given[0].summary } : null,
        next: upcoming[0]?.startsAt ?? null,
      });
      byChild.set(key, child);
    }
    tutors.push({
      token: page.token,
      parentId: page.parentId,
      tutorName: page.tutor.name,
      currency: page.tutor.currency,
      paymentNote: page.tutor.paymentNote,
      childNames: page.children.map((c) => c.student.name),
      dueCents: due,
      creditCents: credit,
      everCharged,
      unpaidLessons,
      unpaidMonths,
    });
  }

  coming.sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
  // Who is owed comes first, then the rest by name.
  tutors.sort((a, b) => Number(b.dueCents > 0) - Number(a.dueCents > 0) || a.tutorName.localeCompare(b.tutorName));
  const children = [...byChild.values()].sort((a, b) => a.name.localeCompare(b.name));
  return { tutors, coming: coming.slice(0, comingLimit), children };
}
