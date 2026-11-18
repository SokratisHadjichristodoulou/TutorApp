import type { Lesson, Material, Student, Transaction, Tutor } from "@/lib/db/schema";
import { isToken } from "@/lib/tokens";

/**
 * What the student page and the parent page show. Nobody is signed in on those pages: the secret
 * in the address is the permission, and this site's Worker (src/worker) checks it and answers
 * with that one family's rows. The Worker decides which columns leave the database: a student
 * link never gets money, a parent link never gets files.
 */

type Row = Record<string, unknown>;
const text = (value: unknown) => (typeof value === "string" ? value : null);
/** The name of the group a lesson was given to, from the lesson's `groups(name)`. */
const groupName = (row: Row) => {
  const group = row.groups;
  return group && typeof group === "object" ? text((group as Row).name) : null;
};

async function read(path: string): Promise<Record<string, Row[]> & { student?: Row } | null> {
  const response = await fetch(path, { headers: { Accept: "application/json" } });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Could not load the page (${response.status})`);
  return response.json();
}

/** The secret at the end of /s/<token> or /p/<token>. */
export function tokenFromPath(pathname: string): string {
  return pathname.split("/").filter(Boolean)[1] ?? "";
}

export type StudentPage = {
  student: Pick<Student, "name" | "subject" | "meetingUrl">;
  tutor: Pick<Tutor, "name" | "email" | "timezone" | "meetingUrl">;
  materials: (Pick<
    Material,
    | "id"
    | "kind"
    | "title"
    | "url"
    | "body"
    | "fileName"
    | "mimeType"
    | "sizeBytes"
    | "fromFamily"
    | "createdAt"
    | "setId"
  > & {
    /** The lesson it is filed under: its title and a few words. */
    lesson: { id: string; title: string; description: string | null } | null;
  })[];
  nextLesson: (Pick<Lesson, "id" | "startsAt" | "minutes" | "meetingUrl"> & { groupName: string | null }) | null;
  homeworkLesson: Pick<Lesson, "id" | "startsAt" | "homework"> | null;
  /** The groups the student is in, each with its next lesson. Never the other students. */
  groups: {
    id: string;
    name: string;
    subject: string | null;
    meetingUrl: string | null;
    nextLesson: Pick<Lesson, "id" | "startsAt" | "minutes" | "meetingUrl"> | null;
    /** What the tutor shared with the group, newest first. */
    materials: StudentPage["materials"];
  }[];
};

const toMaterial = (m: Row): StudentPage["materials"][number] => ({
  id: String(m.id),
  kind: m.kind as Material["kind"],
  title: String(m.title),
  url: text(m.url),
  body: text(m.body),
  fileName: text(m.file_name),
  mimeType: text(m.mime_type),
  sizeBytes: typeof m.size_bytes === "number" ? m.size_bytes : null,
  fromFamily: m.from_family === true,
  createdAt: new Date(String(m.created_at)),
  setId: text(m.set_id),
  lesson: toLesson(m.material_sets),
});

/** The lesson a material is filed under, from its `material_sets(id,title,description)`. */
function toLesson(value: unknown): StudentPage["materials"][number]["lesson"] {
  if (!value || typeof value !== "object") return null;
  const row = value as Row;
  if (typeof row.id !== "string" || typeof row.title !== "string") return null;
  return { id: row.id, title: row.title, description: text(row.description) };
}

/** Materials, homework and the next lesson of one student. Money never appears on this page. */
export async function studentPageByToken(token: string): Promise<StudentPage | null> {
  if (!isToken(token)) return null;
  const page = await read(`/api/s/${token}`);
  const tutor = page?.tutors[0];
  if (!page?.student || !tutor) return null;
  const next = page.nextLessons[0];
  const homework = page.homeworkLessons[0];
  return {
    student: {
      name: String(page.student.name),
      subject: text(page.student.subject),
      meetingUrl: text(page.student.meeting_url),
    },
    tutor: {
      name: String(tutor.name),
      email: String(tutor.email),
      timezone: String(tutor.timezone),
      meetingUrl: text(tutor.meeting_url),
    },
    materials: page.materials.map(toMaterial),
    nextLesson: next
      ? {
          id: String(next.id),
          startsAt: new Date(String(next.starts_at)),
          minutes: Number(next.minutes),
          meetingUrl: text(next.meeting_url),
          groupName: groupName(next),
        }
      : null,
    homeworkLesson: homework
      ? { id: String(homework.id), startsAt: new Date(String(homework.starts_at)), homework: text(homework.homework) }
      : null,
    groups: (page.groups ?? []).flatMap((row) => {
      const group = row.groups as Row | null;
      if (!group || typeof group !== "object") return [];
      const id = String(group.id);
      // Upcoming group lessons come oldest first, so the first of a group's is its next one.
      const next = (page.groupLessons ?? []).find((l) => String(l.group_id) === id);
      return [
        {
          id,
          name: String(group.name),
          subject: text(group.subject),
          meetingUrl: text(group.meeting_url),
          nextLesson: next
            ? {
                id: String(next.id),
                startsAt: new Date(String(next.starts_at)),
                minutes: Number(next.minutes),
                meetingUrl: text(next.meeting_url),
              }
            : null,
          materials: (page.groupMaterials ?? []).filter((m) => String(m.group_id) === id).map(toMaterial),
        },
      ];
    }),
  };
}

export type ParentLesson = Pick<
  Lesson,
  "id" | "studentId" | "startsAt" | "minutes" | "status" | "topic" | "summary" | "homework" | "priceCents" | "charged"
> & {
  /** Set for a lesson given to a group: its name. */
  groupName: string | null;
};

export type ParentPage = {
  tutor: Pick<Tutor, "name" | "email" | "phone" | "timezone" | "currency" | "paymentNote">;
  children: {
    student: Pick<Student, "id" | "name" | "subject" | "hue" | "studentToken" | "billing" | "monthlyCents">;
    lessons: ParentLesson[];
    transactions: Transaction[];
  }[];
};

/** The balance and lesson record of each child of one parent. Materials are not on this page. */
export async function parentPageByToken(token: string): Promise<ParentPage | null> {
  if (!isToken(token)) return null;
  const page = await read(`/api/p/${token}`);
  const tutor = page?.tutors[0];
  if (!page || !tutor || page.students.length === 0) return null;

  const lessons: ParentLesson[] = page.lessons.map((l) => ({
    id: String(l.id),
    studentId: String(l.student_id),
    startsAt: new Date(String(l.starts_at)),
    minutes: Number(l.minutes),
    status: l.status as Lesson["status"],
    topic: text(l.topic),
    summary: text(l.summary),
    homework: text(l.homework),
    priceCents: Number(l.price_cents),
    charged: l.charged === true,
    groupName: groupName(l),
  }));
  const transactions: Transaction[] = page.transactions.map((t) => ({
    id: String(t.id),
    tutorId: "",
    studentId: String(t.student_id),
    kind: t.kind as Transaction["kind"],
    amountCents: Number(t.amount_cents),
    occurredOn: String(t.occurred_on),
    method: text(t.method),
    note: text(t.note),
    period: text(t.period),
    createdAt: new Date(String(t.created_at)),
  }));

  return {
    tutor: {
      name: String(tutor.name),
      email: String(tutor.email),
      phone: text(tutor.phone),
      timezone: String(tutor.timezone),
      currency: String(tutor.currency),
      paymentNote: text(tutor.payment_note),
    },
    children: page.students.map((s) => ({
      student: {
        id: String(s.id),
        name: String(s.name),
        subject: text(s.subject),
        hue: Number(s.hue),
        studentToken: String(s.student_token),
        billing: s.billing === "month" ? "month" : "lesson",
        monthlyCents: s.monthly_cents == null ? null : Number(s.monthly_cents),
      },
      lessons: lessons.filter((l) => l.studentId === s.id),
      transactions: transactions.filter((t) => t.studentId === s.id),
    })),
  };
}
