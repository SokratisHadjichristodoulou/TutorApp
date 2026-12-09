import type { Lesson, Material, Student, Transaction, Tutor } from "@/lib/db/schema";
import { accessToken } from "@/lib/session";
import { isToken } from "@/lib/tokens";

/**
 * What the student page and the parent page show. A link is an invite: the Worker (src/worker)
 * answers only the account that added it (or the tutor whose record it is), with that one
 * family's rows. The Worker decides which columns leave the database: a student link never gets
 * money, a parent link never gets files.
 */

type Row = Record<string, unknown>;
const text = (value: unknown) => (typeof value === "string" ? value : null);
/** The name of the group a lesson was given to, from the lesson's `groups(name)`. */
const groupName = (row: Row) => {
  const group = row.groups;
  return group && typeof group === "object" ? text((group as Row).name) : null;
};

/**
 * Why a link page did not open: no such page, nobody signed in, or an account that has not added
 * this link (yet).
 */
export type LinkProblem = "missing" | "signed-out" | "not-yours";

async function read(path: string): Promise<(Record<string, Row[]> & { student?: Row }) | LinkProblem> {
  const session = await accessToken();
  if (!session) return "signed-out";
  const response = await fetch(path, { headers: { Accept: "application/json", Authorization: `Bearer ${session}` } });
  if (response.status === 404) return "missing";
  if (response.status === 401) return "signed-out";
  if (response.status === 403) return "not-yours";
  if (!response.ok) throw new Error(`Could not load the page (${response.status})`);
  return response.json();
}

/** The secret at the end of /s/<token> or /p/<token>. */
export function tokenFromPath(pathname: string): string {
  return pathname.split("/").filter(Boolean)[1] ?? "";
}

/** A lesson still to come on a student page. A group lesson has its group's id and name. */
export type UpcomingLesson = Pick<Lesson, "id" | "startsAt" | "minutes" | "meetingUrl"> & {
  groupId: string | null;
  groupName: string | null;
};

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
  nextLesson: UpcomingLesson | null;
  /** Every lesson to come, soonest first (up to 40), the next one included. */
  upcoming: UpcomingLesson[];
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
export async function studentPageByToken(token: string): Promise<StudentPage | LinkProblem> {
  if (!isToken(token)) return "missing";
  const page = await read(`/api/s/${token}`);
  if (typeof page === "string") return page;
  const tutor = page.tutors[0];
  if (!page.student || !tutor) return "missing";
  const upcoming: UpcomingLesson[] = page.nextLessons.map((lesson) => ({
    id: String(lesson.id),
    startsAt: new Date(String(lesson.starts_at)),
    minutes: Number(lesson.minutes),
    meetingUrl: text(lesson.meeting_url),
    groupId: text(lesson.group_id),
    groupName: groupName(lesson),
  }));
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
    nextLesson: upcoming[0] ?? null,
    upcoming,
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

/**
 * Where a lesson on a student page is joined: its own link, else its group's (for a group lesson)
 * or the student's (for their own), else the tutor's. Never a student's own one-to-one link for a
 * group lesson.
 */
export function lessonLink(page: Pick<StudentPage, "student" | "tutor" | "groups">, lesson: UpcomingLesson): string | null {
  if (lesson.meetingUrl) return lesson.meetingUrl;
  const own = lesson.groupId || lesson.groupName ? page.groups.find((group) => group.id === lesson.groupId)?.meetingUrl : page.student.meetingUrl;
  return own ?? page.tutor.meetingUrl;
}

/** Where the next lesson is joined. */
export function nextLessonLink(page: Pick<StudentPage, "nextLesson" | "student" | "tutor" | "groups">): string | null {
  return page.nextLesson ? lessonLink(page, page.nextLesson) : null;
}

export type ParentLesson = Pick<
  Lesson,
  "id" | "studentId" | "startsAt" | "minutes" | "status" | "topic" | "summary" | "homework" | "priceCents" | "charged"
> & {
  /** Set for a lesson given to a group: its name. */
  groupName: string | null;
};

export type ParentPage = {
  /** The tutor's record of this parent (not a secret): how an account knows it added this page. */
  parentId: string;
  tutor: Pick<Tutor, "name" | "email" | "phone" | "timezone" | "currency" | "paymentNote">;
  children: {
    student: Pick<Student, "id" | "name" | "subject" | "hue" | "studentToken" | "billing" | "monthlyCents">;
    lessons: ParentLesson[];
    transactions: Transaction[];
  }[];
};

/** The balance and lesson record of each child of one parent. Materials are not on this page. */
export async function parentPageByToken(token: string): Promise<ParentPage | LinkProblem> {
  if (!isToken(token)) return "missing";
  const page = await read(`/api/p/${token}`);
  if (typeof page === "string") return page;
  const tutor = page.tutors[0];
  if (!tutor || page.students.length === 0) return "missing";
  return toParentPage(String((page as Row).parent_id ?? ""), tutor, page.students, page.lessons, page.transactions);
}

/** One parent's page, from the rows the Worker answers with (/api/p/<link> or /api/home). */
function toParentPage(parentId: string, tutor: Row, students: Row[], lessonRows: Row[], transactionRows: Row[]): ParentPage {
  const lessons: ParentLesson[] = lessonRows.map((l) => ({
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
  const transactions: Transaction[] = transactionRows.map((t) => ({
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
    parentId,
    tutor: {
      name: String(tutor.name),
      email: String(tutor.email),
      phone: text(tutor.phone),
      timezone: String(tutor.timezone),
      currency: String(tutor.currency),
      paymentNote: text(tutor.payment_note),
    },
    children: students.map((s) => ({
      student: {
        id: String(s.id),
        name: String(s.name),
        subject: text(s.subject),
        hue: Number(s.hue),
        studentToken: text(s.student_token) ?? "",
        billing: s.billing === "month" ? "month" : "lesson",
        monthlyCents: s.monthly_cents == null ? null : Number(s.monthly_cents),
      },
      lessons: lessons.filter((l) => l.studentId === s.id),
      transactions: transactions.filter((t) => t.studentId === s.id),
    })),
  };
}

/**
 * One tutor's records on a parent's home: a parent page they added (with the link that opens it
 * in full), or, for a child who linked them, that child's records with one tutor (no link, and
 * `childName` says whose).
 */
export type HomeParentPage = ParentPage & { token: string | null; childName: string | null };

/** A child linked to a parent's account (they invited the parent, who accepted). */
export type FamilyChild = { id: string; name: string };
/** An invite to this parent's address that they have not accepted yet. */
export type FamilyInvite = { token: string; studentName: string };
/** A parent a student invited: accepted, or still waiting. */
export type FamilyParent = { id: string; email: string; name: string | null; accepted: boolean };

/** A request the account sent from a tutor's page, as its home lists it. */
export type MemberRequest = {
  id: string;
  /** The tutor's public name. */
  tutor: string;
  /** Their page, while it is still listed. */
  slug: string | null;
  course: string | null;
  /** A parent's request: the child's first name, if they gave it. */
  child: string | null;
  sentAt: Date;
  /** What the tutor did: added them as a student, declined, or nothing yet. */
  answer: "added" | "declined" | "waiting";
};

function toRequests(rows: unknown): MemberRequest[] {
  if (!Array.isArray(rows)) return [];
  return rows.flatMap((row: Row) => {
    if (typeof row.id !== "string") return [];
    const answer = row.answer === "added" || row.answer === "declined" ? row.answer : "waiting";
    return [
      {
        id: row.id,
        tutor: text(row.tutor) ?? "A tutor",
        slug: text(row.slug),
        course: text(row.course),
        child: text(row.child),
        sentAt: new Date(String(row.sent_at)),
        answer,
      },
    ];
  });
}

export type ParentHome = {
  pages: HomeParentPage[];
  /** Pages whose link the tutor has since replaced: added again from the new link. */
  lapsed: number;
  /** The requests sent from tutors' pages, newest first. */
  requests: MemberRequest[];
  /** Children who linked this account, and invites waiting for it. */
  children: FamilyChild[];
  invites: FamilyInvite[];
};

/** What /api/home answers for the signed-in account. Null when signed out or a tutor's. */
async function readHome(): Promise<Row | null> {
  const token = await accessToken();
  if (!token) return null;
  const response = await fetch("/api/home", { headers: { Accept: "application/json", Authorization: `Bearer ${token}` } });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Could not load your home (${response.status})`);
  return (await response.json()) as Row;
}

/**
 * Everything a parent's account gathered: one page per tutor, read by the Worker in one go with
 * the account's own session. Null for an account that is not a parent's.
 */
export async function parentHome(): Promise<ParentHome | null> {
  const home = (await readHome()) as {
    kind?: string;
    links?: { parent_id: string; tutor_id: string; token: string }[];
    lapsed?: unknown[];
    tutors?: Row[];
    students?: Row[];
    lessons?: Row[];
    transactions?: Row[];
    requests?: unknown;
    children?: { id: string; name: string }[];
    invites?: { token: string; student_name: string }[];
  } | null;
  if (home?.kind !== "parent") return null;
  const pages: HomeParentPage[] = [];
  const records = (ids: Set<string>) => ({
    lessons: (home.lessons ?? []).filter((l) => ids.has(String(l.student_id))),
    transactions: (home.transactions ?? []).filter((t) => ids.has(String(t.student_id))),
  });
  for (const link of home.links ?? []) {
    const tutor = (home.tutors ?? []).find((t) => String(t.user_id) === link.tutor_id);
    const students = (home.students ?? []).filter((s) => !s.family_id && String(s.parent_id) === link.parent_id);
    if (!tutor || students.length === 0) continue;
    const { lessons, transactions } = records(new Set(students.map((s) => String(s.id))));
    pages.push({ ...toParentPage(link.parent_id, tutor, students, lessons, transactions), token: link.token, childName: null });
  }
  // Each linked child's records, one page per tutor, as the child's own account holds them.
  const children = (home.children ?? []).map((child) => ({ id: String(child.id), name: String(child.name) }));
  for (const child of children) {
    const theirs = (home.students ?? []).filter((s) => s.family_id === child.id);
    for (const tutorId of new Set(theirs.map((s) => String(s.tutor_id)))) {
      const tutor = (home.tutors ?? []).find((t) => String(t.user_id) === tutorId);
      const students = theirs.filter((s) => String(s.tutor_id) === tutorId);
      if (!tutor) continue;
      const { lessons, transactions } = records(new Set(students.map((s) => String(s.id))));
      pages.push({ ...toParentPage("", tutor, students, lessons, transactions), token: null, childName: child.name });
    }
  }
  return {
    pages,
    lapsed: (home.lapsed ?? []).length,
    requests: toRequests(home.requests),
    children,
    invites: (home.invites ?? []).map((invite) => ({ token: String(invite.token), studentName: String(invite.student_name) })),
  };
}

/** A student page on a student's account: the page as its link shows it, and the link. */
export type HomeStudentPage = StudentPage & { token: string; studentId: string };

export type StudentHome = {
  pages: HomeStudentPage[];
  /** Pages whose link the tutor has since replaced: added again from the new link. */
  lapsed: number;
  /** The requests sent from tutors' pages, newest first. */
  requests: MemberRequest[];
  /** The parents they invited. */
  parents: FamilyParent[];
};

/**
 * Everything a student's account gathered. The Worker lists the links; each page is then read as
 * the link itself reads it, so a student's home never holds more than their pages do: no money.
 * Null for an account that is not a student's.
 */
export async function studentHome(): Promise<StudentHome | null> {
  const home = (await readHome()) as {
    kind?: string;
    links?: { student_id: string; token: string }[];
    lapsed?: unknown[];
    requests?: unknown;
    parents?: { id: string; email: string; name: string | null; accepted: boolean }[];
  } | null;
  if (home?.kind !== "student") return null;
  const read = await Promise.all(
    (home.links ?? []).map(async (link) => {
      const page = await studentPageByToken(link.token);
      return typeof page === "object" ? { ...page, token: link.token, studentId: link.student_id } : null;
    }),
  );
  const pages = read.filter((page): page is HomeStudentPage => page !== null);
  // A page gone between the two reads counts as lapsed too: its link no longer opens it.
  return {
    pages,
    lapsed: (home.lapsed ?? []).length + read.length - pages.length,
    requests: toRequests(home.requests),
    parents: (home.parents ?? []).map((p) => ({ id: String(p.id), email: String(p.email), name: p.name ? String(p.name) : null, accepted: p.accepted === true })),
  };
}
