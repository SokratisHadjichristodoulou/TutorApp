import "server-only";
import { and, asc, desc, eq, gte, isNull, lt, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  lessons,
  materials,
  students,
  transactions,
  tutors,
  type Lesson,
  type Student,
} from "@/lib/db/schema";
import { buildLedger, type Ledger } from "@/lib/ledger";

export type LessonRow = Lesson & { studentName: string; studentHue: number };

const lessonWithStudent = {
  lesson: lessons,
  studentName: students.name,
  studentHue: students.hue,
};

function flatten(rows: { lesson: Lesson; studentName: string; studentHue: number }[]): LessonRow[] {
  return rows.map((r) => ({ ...r.lesson, studentName: r.studentName, studentHue: r.studentHue }));
}

export async function listStudents(tutorId: string, includeArchived = false): Promise<Student[]> {
  return db
    .select()
    .from(students)
    .where(
      includeArchived
        ? eq(students.tutorId, tutorId)
        : and(eq(students.tutorId, tutorId), isNull(students.archivedAt)),
    )
    .orderBy(asc(students.name));
}

export async function getStudent(tutorId: string, id: string): Promise<Student | undefined> {
  const [row] = await db
    .select()
    .from(students)
    .where(and(eq(students.tutorId, tutorId), eq(students.id, id)))
    .limit(1);
  return row;
}

/** Lessons whose start falls in [from, to), oldest first. */
export async function lessonsBetween(tutorId: string, from: Date, to: Date): Promise<LessonRow[]> {
  const rows = await db
    .select(lessonWithStudent)
    .from(lessons)
    .innerJoin(students, eq(lessons.studentId, students.id))
    .where(and(eq(lessons.tutorId, tutorId), gte(lessons.startsAt, from), lt(lessons.startsAt, to)))
    .orderBy(asc(lessons.startsAt));
  return flatten(rows);
}

/** Lessons that have ended but were never logged, oldest first. */
export async function lessonsToLog(tutorId: string, now: Date): Promise<LessonRow[]> {
  const rows = await db
    .select(lessonWithStudent)
    .from(lessons)
    .innerJoin(students, eq(lessons.studentId, students.id))
    .where(
      and(
        eq(lessons.tutorId, tutorId),
        eq(lessons.status, "scheduled"),
        sql`${lessons.startsAt} + (${lessons.minutes} * interval '1 minute') <= ${now.toISOString()}::timestamptz`,
      ),
    )
    .orderBy(asc(lessons.startsAt))
    .limit(50);
  return flatten(rows);
}

/** The lesson happening now or the next one to start. */
export async function nextLesson(tutorId: string, now: Date): Promise<LessonRow | undefined> {
  const rows = await db
    .select(lessonWithStudent)
    .from(lessons)
    .innerJoin(students, eq(lessons.studentId, students.id))
    .where(
      and(
        eq(lessons.tutorId, tutorId),
        eq(lessons.status, "scheduled"),
        sql`${lessons.startsAt} + (${lessons.minutes} * interval '1 minute') > ${now.toISOString()}::timestamptz`,
      ),
    )
    .orderBy(asc(lessons.startsAt))
    .limit(1);
  return flatten(rows)[0];
}

export async function studentLessons(tutorId: string, studentId: string): Promise<Lesson[]> {
  return db
    .select()
    .from(lessons)
    .where(and(eq(lessons.tutorId, tutorId), eq(lessons.studentId, studentId)))
    .orderBy(desc(lessons.startsAt));
}

export async function studentMaterials(tutorId: string, studentId: string) {
  return db
    .select()
    .from(materials)
    .where(and(eq(materials.tutorId, tutorId), eq(materials.studentId, studentId)))
    .orderBy(desc(materials.createdAt));
}

export async function studentTransactions(tutorId: string, studentId: string) {
  return db
    .select()
    .from(transactions)
    .where(and(eq(transactions.tutorId, tutorId), eq(transactions.studentId, studentId)))
    .orderBy(desc(transactions.occurredOn), desc(transactions.createdAt));
}

/** One ledger per student, built from every lesson that counts and every transaction. */
export async function ledgersByStudent(tutorId: string): Promise<Map<string, Ledger>> {
  const [billed, txs] = await Promise.all([
    db
      .select({
        id: lessons.id,
        studentId: lessons.studentId,
        startsAt: lessons.startsAt,
        minutes: lessons.minutes,
        status: lessons.status,
        priceCents: lessons.priceCents,
        charged: lessons.charged,
        topic: lessons.topic,
      })
      .from(lessons)
      .where(and(eq(lessons.tutorId, tutorId), eq(lessons.charged, true))),
    db.select().from(transactions).where(eq(transactions.tutorId, tutorId)),
  ]);

  const ids = new Set<string>([...billed.map((l) => l.studentId), ...txs.map((t) => t.studentId)]);
  const result = new Map<string, Ledger>();
  for (const id of ids) {
    result.set(
      id,
      buildLedger(
        billed.filter((l) => l.studentId === id),
        txs.filter((t) => t.studentId === id),
      ),
    );
  }
  return result;
}

export async function recentPayments(tutorId: string, limit = 30) {
  return db
    .select({
      tx: transactions,
      studentName: students.name,
      studentHue: students.hue,
    })
    .from(transactions)
    .innerJoin(students, eq(transactions.studentId, students.id))
    .where(eq(transactions.tutorId, tutorId))
    .orderBy(desc(transactions.occurredOn), desc(transactions.createdAt))
    .limit(limit);
}

/** Everything the family page shows, looked up by the secret in the link. */
export async function portalByToken(token: string) {
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(token)) return null;
  const [row] = await db
    .select({ student: students, tutor: tutors })
    .from(students)
    .innerJoin(tutors, eq(students.tutorId, tutors.userId))
    .where(eq(students.portalToken, token))
    .limit(1);
  if (!row || row.student.archivedAt) return null;

  const { student, tutor } = row;
  const [lessonRows, materialRows, txRows] = await Promise.all([
    db
      .select()
      .from(lessons)
      .where(eq(lessons.studentId, student.id))
      .orderBy(desc(lessons.startsAt)),
    db
      .select()
      .from(materials)
      .where(and(eq(materials.studentId, student.id), eq(materials.shared, true)))
      .orderBy(desc(materials.createdAt)),
    db.select().from(transactions).where(eq(transactions.studentId, student.id)),
  ]);

  return { student, tutor, lessons: lessonRows, materials: materialRows, transactions: txRows };
}

export async function tutorByCalendarToken(token: string) {
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(token)) return null;
  const [tutor] = await db.select().from(tutors).where(eq(tutors.calendarToken, token)).limit(1);
  return tutor ?? null;
}
