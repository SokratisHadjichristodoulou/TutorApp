import "server-only";
import { cache } from "react";
import {
  toLesson,
  toMaterial,
  toParent,
  toStudent,
  toTransaction,
  toTutor,
  type Lesson,
  type Material,
  type Parent,
  type Student,
  type Transaction,
} from "@/lib/db/schema";
import { buildLedger, type Ledger } from "@/lib/ledger";
import { createAdminClient } from "@/lib/supabase/admin";
import { maybe, must, selectAll } from "@/lib/supabase/must";
import { createClient } from "@/lib/supabase/server";
import { isToken } from "@/lib/tokens";

export type LessonRow = Lesson & { studentName: string; studentHue: number };

/** One client per request; it acts as the signed-in tutor, so row level security applies. */
const db = cache(createClient);

/** Names and colours for every student of this tutor, archived ones included. */
const studentIndex = cache(async (tutorId: string) => {
  const supabase = await db();
  const rows = must(
    await supabase.from("students").select("id, name, hue").eq("tutor_id", tutorId),
  );
  return new Map(rows.map((s) => [s.id, s]));
});

async function withStudents(tutorId: string, lessons: Lesson[]): Promise<LessonRow[]> {
  const index = await studentIndex(tutorId);
  return lessons.map((lesson) => ({
    ...lesson,
    studentName: index.get(lesson.studentId)?.name ?? "Student",
    studentHue: index.get(lesson.studentId)?.hue ?? 0,
  }));
}

export async function listStudents(tutorId: string, includeArchived = false): Promise<Student[]> {
  const supabase = await db();
  let query = supabase.from("students").select("*").eq("tutor_id", tutorId).order("name");
  if (!includeArchived) query = query.is("archived_at", null);
  return must(await query).map(toStudent);
}

export async function getStudent(tutorId: string, id: string): Promise<Student | undefined> {
  const supabase = await db();
  const row = maybe(
    await supabase.from("students").select("*").eq("tutor_id", tutorId).eq("id", id).maybeSingle(),
  );
  return row ? toStudent(row) : undefined;
}

/** Every parent of this tutor. One parent can have several students. */
export async function listParents(tutorId: string): Promise<Parent[]> {
  const supabase = await db();
  const rows = must(
    await supabase.from("parents").select("*").eq("tutor_id", tutorId).order("created_at"),
  );
  return rows.map(toParent);
}

/** Lessons whose start falls in [from, to), oldest first. */
export async function lessonsBetween(tutorId: string, from: Date, to: Date): Promise<LessonRow[]> {
  const supabase = await db();
  const rows = must(
    await supabase
      .from("lessons")
      .select("*")
      .eq("tutor_id", tutorId)
      .gte("starts_at", from.toISOString())
      .lt("starts_at", to.toISOString())
      .order("starts_at"),
  );
  return withStudents(tutorId, rows.map(toLesson));
}

/** Lessons that have ended but were never logged, oldest first. */
export async function lessonsToLog(tutorId: string, now: Date): Promise<LessonRow[]> {
  const supabase = await db();
  const rows = must(
    await supabase
      .from("lessons")
      .select("*")
      .eq("tutor_id", tutorId)
      .eq("status", "scheduled")
      .lte("ends_at", now.toISOString())
      .order("starts_at")
      .limit(50),
  );
  return withStudents(tutorId, rows.map(toLesson));
}

/** The lesson happening now or the next one to start. */
export async function nextLesson(tutorId: string, now: Date): Promise<LessonRow | undefined> {
  const supabase = await db();
  const rows = must(
    await supabase
      .from("lessons")
      .select("*")
      .eq("tutor_id", tutorId)
      .eq("status", "scheduled")
      .gt("ends_at", now.toISOString())
      .order("starts_at")
      .limit(1),
  );
  return (await withStudents(tutorId, rows.map(toLesson)))[0];
}

export async function studentLessons(tutorId: string, studentId: string): Promise<Lesson[]> {
  const supabase = await db();
  const rows = await selectAll((from, to) =>
    supabase
      .from("lessons")
      .select("*")
      .eq("tutor_id", tutorId)
      .eq("student_id", studentId)
      .order("starts_at", { ascending: false })
      .range(from, to),
  );
  return rows.map(toLesson);
}

export async function studentMaterials(tutorId: string, studentId: string): Promise<Material[]> {
  const supabase = await db();
  const rows = must(
    await supabase
      .from("materials")
      .select("*")
      .eq("tutor_id", tutorId)
      .eq("student_id", studentId)
      .order("created_at", { ascending: false }),
  );
  return rows.map(toMaterial);
}

export async function studentTransactions(tutorId: string, studentId: string): Promise<Transaction[]> {
  const supabase = await db();
  const rows = must(
    await supabase
      .from("transactions")
      .select("*")
      .eq("tutor_id", tutorId)
      .eq("student_id", studentId)
      .order("occurred_on", { ascending: false })
      .order("created_at", { ascending: false }),
  );
  return rows.map(toTransaction);
}

/** One ledger per student, built from every lesson that counts and every transaction. */
export async function ledgersByStudent(tutorId: string): Promise<Map<string, Ledger>> {
  const supabase = await db();
  const [billed, txs] = await Promise.all([
    selectAll((from, to) =>
      supabase
        .from("lessons")
        .select("*")
        .eq("tutor_id", tutorId)
        .eq("charged", true)
        .order("starts_at")
        .range(from, to),
    ),
    selectAll((from, to) =>
      supabase
        .from("transactions")
        .select("*")
        .eq("tutor_id", tutorId)
        .order("created_at")
        .range(from, to),
    ),
  ]);

  const lessons = billed.map(toLesson);
  const transactions = txs.map(toTransaction);
  const ids = new Set<string>([
    ...lessons.map((l) => l.studentId),
    ...transactions.map((t) => t.studentId),
  ]);
  const result = new Map<string, Ledger>();
  for (const id of ids) {
    result.set(
      id,
      buildLedger(
        lessons.filter((l) => l.studentId === id),
        transactions.filter((t) => t.studentId === id),
      ),
    );
  }
  return result;
}

export async function recentPayments(tutorId: string, limit = 30) {
  const supabase = await db();
  const [rows, index] = await Promise.all([
    supabase
      .from("transactions")
      .select("*")
      .eq("tutor_id", tutorId)
      .order("occurred_on", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(limit),
    studentIndex(tutorId),
  ]);
  return must(rows).map((row) => ({
    tx: toTransaction(row),
    studentName: index.get(row.student_id)?.name ?? "Student",
    studentHue: index.get(row.student_id)?.hue ?? 0,
  }));
}

/**
 * What the student's own page shows: materials, homework and the next lesson. Looked up by the
 * secret in the link. There is no signed-in user here, so this reads with the service role and
 * must only ever return this one student. Money never appears on this page.
 */
export async function studentPageByToken(token: string) {
  if (!isToken(token)) return null;
  const admin = createAdminClient();

  const studentRow = maybe(
    await admin.from("students").select("*").eq("student_token", token).maybeSingle(),
  );
  if (!studentRow || studentRow.archived_at) return null;
  const tutorRow = maybe(
    await admin.from("tutors").select("*").eq("user_id", studentRow.tutor_id).maybeSingle(),
  );
  if (!tutorRow) return null;

  const nowIso = new Date().toISOString();
  const [materialRows, nextRows, homeworkRows] = await Promise.all([
    admin
      .from("materials")
      .select("*")
      .eq("student_id", studentRow.id)
      .eq("shared", true)
      .order("created_at", { ascending: false })
      .limit(500),
    admin
      .from("lessons")
      .select("*")
      .eq("student_id", studentRow.id)
      .eq("status", "scheduled")
      .gt("ends_at", nowIso)
      .order("starts_at")
      .limit(1),
    admin
      .from("lessons")
      .select("*")
      .eq("student_id", studentRow.id)
      .eq("status", "completed")
      .not("homework", "is", null)
      .order("starts_at", { ascending: false })
      .limit(1),
  ]);

  return {
    student: toStudent(studentRow),
    tutor: toTutor(tutorRow),
    materials: must(materialRows).map(toMaterial),
    nextLesson: must(nextRows).map(toLesson)[0] ?? null,
    homeworkLesson: must(homeworkRows).map(toLesson)[0] ?? null,
  };
}

/**
 * What the parent's page shows: the balance and lesson record of each of their children.
 * Looked up by the secret in the link; reads with the service role and must only ever return
 * this one parent's students.
 */
export async function parentPageByToken(token: string) {
  if (!isToken(token)) return null;
  const admin = createAdminClient();

  const parentRow = maybe(
    await admin.from("parents").select("*").eq("portal_token", token).maybeSingle(),
  );
  if (!parentRow) return null;
  const [tutorRow, studentRows] = await Promise.all([
    admin.from("tutors").select("*").eq("user_id", parentRow.tutor_id).maybeSingle(),
    admin
      .from("students")
      .select("*")
      .eq("parent_id", parentRow.id)
      .is("archived_at", null)
      .order("name"),
  ]);
  const tutor = maybe(tutorRow);
  const students = must(studentRows);
  if (!tutor || students.length === 0) return null;

  const children = await Promise.all(
    students.map(async (studentRow) => {
      const [lessonRows, txRows] = await Promise.all([
        selectAll((from, to) =>
          admin
            .from("lessons")
            .select("*")
            .eq("student_id", studentRow.id)
            .order("starts_at", { ascending: false })
            .range(from, to),
        ),
        selectAll((from, to) =>
          admin
            .from("transactions")
            .select("*")
            .eq("student_id", studentRow.id)
            .order("created_at")
            .range(from, to),
        ),
      ]);
      return {
        student: toStudent(studentRow),
        lessons: lessonRows.map(toLesson),
        transactions: txRows.map(toTransaction),
      };
    }),
  );

  return { parent: toParent(parentRow), tutor: toTutor(tutor), children };
}
