import {
  toGroup,
  toLesson,
  toMaterial,
  toMaterialSet,
  toParent,
  toStudent,
  toTransaction,
  type Group,
  type Lesson,
  type Material,
  type MaterialSet,
  type Parent,
  type Student,
  type Transaction,
} from "@/lib/db/schema";
import { combineSessions, type Combined } from "@/lib/groups";
import { buildLedger, type Ledger } from "@/lib/ledger";
import { maybe, must, selectAll } from "@/lib/supabase/must";
import { createClient } from "@/lib/supabase/browser";
import type { MaterialOwner } from "@/lib/storage";

export type LessonRow = Lesson & { studentName: string; studentHue: number };
/** A lesson in the tutor's lists, where a group lesson shows once for the whole group. */
export type ListedLesson = Combined<LessonRow>;

/**
 * What a signed-in tutor's pages read. Everything here runs in the browser with the tutor's own
 * session, so row level security applies: a tutor can only ever get their own rows.
 */
const db = async () => createClient();

type StudentIndex = Map<string, { id: string; name: string; hue: number }>;
let indexed: { tutorId: string; at: number; rows: Promise<StudentIndex> } | null = null;

/** Names and colours for every student of this tutor, archived ones included. */
function studentIndex(tutorId: string): Promise<StudentIndex> {
  // The lists a page loads together each ask for this; one read serves them all.
  if (indexed && indexed.tutorId === tutorId && Date.now() - indexed.at < 2000) return indexed.rows;
  const rows = (async () => {
    const supabase = await db();
    const found = must(await supabase.from("students").select("id, name, hue").eq("tutor_id", tutorId));
    return new Map(found.map((s) => [s.id, s]));
  })();
  indexed = { tutorId, at: Date.now(), rows };
  rows.catch(() => {
    indexed = null;
  });
  return rows;
}

type GroupIndex = Map<string, { id: string; name: string; hue: number }>;
let groupsIndexed: { tutorId: string; at: number; rows: Promise<GroupIndex> } | null = null;

/** Names and colours of this tutor's groups. */
export function groupIndex(tutorId: string): Promise<GroupIndex> {
  if (groupsIndexed && groupsIndexed.tutorId === tutorId && Date.now() - groupsIndexed.at < 2000) {
    return groupsIndexed.rows;
  }
  const rows = (async () => {
    const supabase = await db();
    const found = must(await supabase.from("groups").select("id, name, hue").eq("tutor_id", tutorId));
    return new Map(found.map((g) => [g.id, g]));
  })();
  groupsIndexed = { tutorId, at: Date.now(), rows };
  rows.catch(() => {
    groupsIndexed = null;
  });
  return rows;
}

/** The same lessons, with each group lesson shown once instead of once per student. */
export async function byGroupLesson(tutorId: string, rows: LessonRow[]): Promise<ListedLesson[]> {
  if (!rows.some((row) => row.groupSessionId)) return rows.map((row) => ({ ...row, session: null }));
  return combineSessions(rows, await groupIndex(tutorId));
}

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

/** The lesson happening now or the next one to start; a group lesson with every student's row. */
export async function nextLesson(tutorId: string, now: Date): Promise<ListedLesson | undefined> {
  const supabase = await db();
  let rows = must(
    await supabase
      .from("lessons")
      .select("*")
      .eq("tutor_id", tutorId)
      .eq("status", "scheduled")
      .gt("ends_at", now.toISOString())
      .order("starts_at")
      .order("id")
      .limit(1),
  );
  const session = rows[0]?.group_session_id;
  if (session) {
    rows = must(
      await supabase.from("lessons").select("*").eq("tutor_id", tutorId).eq("group_session_id", session),
    );
  }
  return (await byGroupLesson(tutorId, await withStudents(tutorId, rows.map(toLesson))))[0];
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

/** Every lesson ever given to one group, newest first, one row per student. */
export async function groupLessons(tutorId: string, groupId: string): Promise<LessonRow[]> {
  const supabase = await db();
  const rows = await selectAll((from, to) =>
    supabase
      .from("lessons")
      .select("*")
      .eq("tutor_id", tutorId)
      .eq("group_id", groupId)
      .order("starts_at", { ascending: false })
      .order("id")
      .range(from, to),
  );
  return withStudents(tutorId, rows.map(toLesson));
}

/** What the tutor shared with a whole group, newest first. */
export async function groupMaterials(tutorId: string, groupId: string): Promise<Material[]> {
  const supabase = await db();
  const rows = must(
    await supabase
      .from("materials")
      .select("*")
      .eq("tutor_id", tutorId)
      .eq("group_id", groupId)
      .order("created_at", { ascending: false }),
  );
  return rows.map(toMaterial);
}

export type GroupWithMembers = Group & { memberIds: string[] };

/** This tutor's groups, by name, each with the ids of its students. */
export async function listGroups(tutorId: string): Promise<GroupWithMembers[]> {
  const supabase = await db();
  const [groups, members] = await Promise.all([
    supabase.from("groups").select("*").eq("tutor_id", tutorId).order("name"),
    supabase.from("group_members").select("group_id, student_id").eq("tutor_id", tutorId).order("created_at"),
  ]);
  const byGroup = new Map<string, string[]>();
  for (const m of must(members)) byGroup.set(m.group_id, [...(byGroup.get(m.group_id) ?? []), m.student_id]);
  return must(groups).map((row) => ({ ...toGroup(row), memberIds: byGroup.get(row.id) ?? [] }));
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

/** The lessons on a student's or a group's materials shelf, newest first. */
export async function materialSets(tutorId: string, owner: MaterialOwner): Promise<MaterialSet[]> {
  const supabase = await db();
  const query = supabase.from("material_sets").select("*").eq("tutor_id", tutorId);
  const rows = must(
    await ("groupId" in owner ? query.eq("group_id", owner.groupId) : query.eq("student_id", owner.studentId)).order(
      "created_at",
      { ascending: false },
    ),
  );
  return rows.map(toMaterialSet);
}
