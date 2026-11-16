import type { LessonStatus } from "@/lib/db/schema";

/** What the browser needs to know about a student to schedule, bill and message. */
export type StudentLite = {
  id: string;
  name: string;
  hue: number;
  subject: string | null;
  /** Effective hourly rate: the student's own, or the tutor's default. */
  rateCents: number;
  /** "month": a fixed fee covers the lessons, so they are not charged one by one by default. */
  billing: "lesson" | "month";
  lessonMinutes: number;
  meetingUrl: string | null;
  parentId: string | null;
  parentName: string | null;
  parentEmail: string | null;
  parentPhone: string | null;
  /** The parent's page: payments and the lesson record, for all their children. */
  parentUrl: string | null;
  /** The student's own page: materials and homework. */
  studentUrl: string;
  /** Other students who share this parent. */
  siblingNames: string[];
};

export type LessonLite = {
  id: string;
  studentId: string;
  studentName: string;
  studentHue: number;
  /** ISO instant. */
  startsAt: string;
  /** Calendar day and clock time in the tutor's time zone. */
  day: string;
  time: string;
  endTime: string;
  minutes: number;
  status: LessonStatus;
  topic: string | null;
  summary: string | null;
  homework: string | null;
  privateNotes: string | null;
  priceCents: number;
  charged: boolean;
  meetingUrl: string | null;
  inSeries: boolean;
  /** The lesson's end time has passed. */
  ended: boolean;
  /** "Thu 12 Nov", for messages. */
  dateLabel: string;
};

export type WorkspaceData = {
  tutorName: string;
  currency: string;
  timezone: string;
  /** Today in the tutor's time zone. */
  today: string;
  /** The next half hour from now, as a sensible default start time. */
  nextSlot: string;
  paymentNote: string | null;
  students: StudentLite[];
};
