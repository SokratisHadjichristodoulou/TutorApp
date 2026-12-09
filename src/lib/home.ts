import { lessonLink, nextLessonLink, type HomeParentPage, type HomeStudentPage } from "@/lib/data/portal";
import { buildLedger, type ChargeState } from "@/lib/ledger";

/**
 * A parent's home, worked out from every tutor's page they added: what each tutor is owed, the
 * next lessons across all of them, and each child's latest homework and lesson from each tutor.
 * No browser APIs here, so it is unit-tested.
 */

export type HomeTutor = {
  /** The parent page's link; null for a linked child's records, which have no page of the parent's. */
  token: string | null;
  parentId: string;
  /** Set for a linked child's records: whose account they come from. */
  childName: string | null;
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
  token: string | null;
  tutorName: string;
  subject: string | null;
  homework: { text: string; setAt: Date } | null;
  last: { at: Date; topic: string | null; summary: string | null } | null;
  next: Date | null;
};

export type HomeChild = { name: string; hue: number; tutors: HomeChildTutor[] };

/**
 * One lesson in a home's calendar: every tutor's lessons together, each saying whose it is.
 * `child` is set on a parent's home; `link` (where to join) on a student's.
 */
export type CalendarEntry = {
  key: string;
  startsAt: Date;
  minutes: number;
  tutorName: string;
  /** The course or the group: "Maths, Year 10", "GCSE Maths". */
  what: string | null;
  child: string | null;
  hue: number | null;
  link: string | null;
  /**
   * On a parent's home, what the lesson costs: the price of one to come, whether one given is
   * paid, or that it is covered by a monthly fee. Never on a student's home.
   */
  money: LessonMoney | null;
};

export type LessonMoney =
  | { kind: "price"; cents: number; currency: string }
  | { kind: "charge"; cents: number; currency: string; state: ChargeState }
  | { kind: "monthly" };

/** How far ahead a home's calendar looks, and (on a parent's) how far back. */
export const CALENDAR_DAYS = 28;
export const CALENDAR_PAST_DAYS = 7;

const inCalendar = (now: Date) => {
  const from = now.getTime();
  const until = from + CALENDAR_DAYS * 86_400_000;
  return (startsAt: Date, minutes: number) => startsAt.getTime() + minutes * 60_000 > from && startsAt.getTime() < until;
};

export type HomeSummary = { tutors: HomeTutor[]; coming: HomeLesson[]; children: HomeChild[]; calendar: CalendarEntry[] };

/** Children are the same child across tutors when their names match, ignoring case and spaces. */
const sameName = (name: string) => name.trim().replace(/\s+/g, " ").toLowerCase();

export function summarizeHome(pages: HomeParentPage[], now: Date, comingLimit = 6): HomeSummary {
  const nowMs = now.getTime();
  const tutors: HomeTutor[] = [];
  const coming: HomeLesson[] = [];
  const calendar: CalendarEntry[] = [];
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
      // The calendar: the past week and the next four, with what each lesson costs or cost.
      for (const lesson of lessons) {
        const at = lesson.startsAt.getTime();
        if (lesson.status === "cancelled" || at < nowMs - CALENDAR_PAST_DAYS * 86_400_000 || at >= nowMs + CALENDAR_DAYS * 86_400_000) continue;
        const state = ledger.lessonState.get(lesson.id);
        const currency = page.tutor.currency;
        const money: LessonMoney | null =
          student.billing === "month"
            ? { kind: "monthly" }
            : state
              ? { kind: "charge", cents: lesson.priceCents, currency, state }
              : lesson.status === "scheduled" && lesson.priceCents > 0
                ? { kind: "price", cents: lesson.priceCents, currency }
                : null;
        calendar.push({
          key: `${page.token ?? page.childName ?? ""}-${lesson.id}`,
          startsAt: lesson.startsAt,
          minutes: lesson.minutes,
          tutorName: page.tutor.name,
          what: lesson.groupName ?? student.subject,
          child: student.name,
          hue: student.hue,
          link: null,
          money,
        });
      }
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
      childName: page.childName,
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
  calendar.sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
  // Who is owed comes first, then the rest by name.
  tutors.sort((a, b) => Number(b.dueCents > 0) - Number(a.dueCents > 0) || a.tutorName.localeCompare(b.tutorName));
  const children = [...byChild.values()].sort((a, b) => a.name.localeCompare(b.name));
  return { tutors, coming: coming.slice(0, comingLimit), children, calendar };
}

/* ---------------------------------------------------------------------------------------------- */
/* A student's home                                                                               */
/* ---------------------------------------------------------------------------------------------- */

/** A tutor's next lesson on a student's home, with where to join it. */
export type StudentHomeLesson = {
  id: string;
  token: string;
  tutorName: string;
  subject: string | null;
  groupName: string | null;
  startsAt: Date;
  minutes: number;
  link: string | null;
};

export type StudentHomework = { token: string; tutorName: string; text: string; setAt: Date };

export type StudentHomeSummary = {
  /** Each tutor's next lesson, soonest first. */
  coming: StudentHomeLesson[];
  /** Every tutor's lessons for the next four weeks, together, soonest first. */
  calendar: CalendarEntry[];
  /** Each tutor's latest homework, newest first. */
  homework: StudentHomework[];
  /** The pages themselves, by tutor and then course: where the materials and groups are. */
  pages: HomeStudentPage[];
};

/**
 * A student's home, from every student page they added: the next lesson with each tutor and the
 * latest homework from each, side by side. The pages hold no money, so neither does this.
 */
export function summarizeStudentHome(pages: HomeStudentPage[], now: Date = new Date()): StudentHomeSummary {
  const coming: StudentHomeLesson[] = [];
  const calendar: CalendarEntry[] = [];
  const homework: StudentHomework[] = [];
  const shown = inCalendar(now);
  for (const page of pages) {
    for (const lesson of page.upcoming ?? []) {
      if (!shown(lesson.startsAt, lesson.minutes)) continue;
      calendar.push({
        key: `${page.token}-${lesson.id}`,
        startsAt: lesson.startsAt,
        minutes: lesson.minutes,
        tutorName: page.tutor.name,
        what: lesson.groupName ?? page.student.subject,
        child: null,
        hue: null,
        link: lessonLink(page, lesson),
        // A student's home never says what anything costs.
        money: null,
      });
    }
    const next = page.nextLesson;
    if (next) {
      coming.push({
        id: next.id,
        token: page.token,
        tutorName: page.tutor.name,
        subject: page.student.subject,
        groupName: next.groupName,
        startsAt: next.startsAt,
        minutes: next.minutes,
        link: nextLessonLink(page),
      });
    }
    const set = page.homeworkLesson;
    if (set?.homework) homework.push({ token: page.token, tutorName: page.tutor.name, text: set.homework, setAt: set.startsAt });
  }
  coming.sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
  calendar.sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
  homework.sort((a, b) => b.setAt.getTime() - a.setAt.getTime());
  const sorted = [...pages].sort(
    (a, b) => a.tutor.name.localeCompare(b.tutor.name) || (a.student.subject ?? "").localeCompare(b.student.subject ?? ""),
  );
  return { coming, calendar, homework, pages: sorted };
}
