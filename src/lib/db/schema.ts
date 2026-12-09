/**
 * The shapes the app works with: camelCase, with real Date objects. Rows come
 * from Supabase in snake_case with ISO strings (src/lib/supabase/types.ts) and
 * are converted here, in one place.
 */
import type {
  Billing,
  GroupRow,
  LessonRow,
  LessonStatus,
  MaterialKind,
  MaterialRow,
  MaterialSetRow,
  EnquiryRow,
  ParentRow,
  StudentRow,
  TransactionKind,
  TransactionRow,
  TutorCourseRow,
  TutorProfileRow,
  TutorRow,
} from "@/lib/supabase/types";

export type { Billing, LessonStatus } from "@/lib/supabase/types";

export type Tutor = {
  userId: string;
  name: string;
  email: string;
  timezone: string;
  currency: string;
  /** Default price of one hour, in minor units (cents). */
  rateCents: number;
  lessonMinutes: number;
  meetingUrl: string | null;
  /** How parents should pay, shown on the parent page. */
  paymentNote: string | null;
  /** A number parents can message, shown on the parent page. */
  phone: string | null;
  calendarToken: string;
  onboardedAt: Date | null;
  createdAt: Date;
};

/** A parent or guardian. One parent can have several students (siblings). */
export type Parent = {
  id: string;
  tutorId: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  /** Secret for the parent page (payments). Replacing it revokes the old link. */
  portalToken: string;
  createdAt: Date;
};

export type Student = {
  id: string;
  tutorId: string;
  parentId: string | null;
  name: string;
  subject: string | null;
  /** Index into the fixed student colour wheel. */
  hue: number;
  /** Hourly rate override; null means the tutor's default. */
  rateCents: number | null;
  lessonMinutes: number | null;
  meetingUrl: string | null;
  /** Private to the tutor. */
  notes: string | null;
  /** Secret for the student page (materials). Replacing it revokes the old link. */
  studentToken: string;
  billing: Billing;
  /** The fee per month when billing is "month". */
  monthlyCents: number | null;
  /** First day (YYYY-MM-DD) of the last month a monthly fee was added for. */
  billedThrough: string | null;
  archivedAt: Date | null;
  createdAt: Date;
};

export type Lesson = {
  id: string;
  tutorId: string;
  studentId: string;
  startsAt: Date;
  minutes: number;
  status: LessonStatus;
  topic: string | null;
  /** Shown on the parent page once the lesson is logged. */
  summary: string | null;
  homework: string | null;
  /** Never shown to the student or the parent. */
  privateNotes: string | null;
  priceCents: number;
  /** True when this lesson counts towards what the parent owes. */
  charged: boolean;
  meetingUrl: string | null;
  /** Lessons created together as a weekly series share this id. */
  seriesId: string | null;
  /** The group this lesson was taught to. Null for a one-to-one lesson, or once the group is deleted. */
  groupId: string | null;
  /** Shared by the rows of one group lesson, one row per student. */
  groupSessionId: string | null;
  createdAt: Date;
  updatedAt: Date;
};

/** Several students taught together. Each student pays `priceCents` for each lesson. */
export type Group = {
  id: string;
  tutorId: string;
  name: string;
  subject: string | null;
  hue: number;
  priceCents: number;
  lessonMinutes: number | null;
  meetingUrl: string | null;
  createdAt: Date;
};

export type Material = {
  id: string;
  tutorId: string;
  /** Null for a group's material. */
  studentId: string | null;
  /** Set for a material shared with every student in a group. */
  groupId: string | null;
  lessonId: string | null;
  /** The lesson on the materials shelf it is filed under, if any. */
  setId: string | null;
  kind: MaterialKind;
  title: string;
  url: string | null;
  body: string | null;
  storageKey: string | null;
  fileName: string | null;
  mimeType: string | null;
  sizeBytes: number | null;
  /** Uploaded by the student, through their page. */
  fromFamily: boolean;
  /** Visible on the student's page. */
  shared: boolean;
  createdAt: Date;
};

export type Transaction = {
  id: string;
  tutorId: string;
  studentId: string;
  kind: TransactionKind;
  amountCents: number;
  /** YYYY-MM-DD */
  occurredOn: string;
  method: string | null;
  note: string | null;
  /** YYYY-MM-01 for a monthly fee: the month it covers. Null otherwise. */
  period: string | null;
  createdAt: Date;
};

const date = (value: string | null) => (value ? new Date(value) : null);

export const toTutor = (r: TutorRow): Tutor => ({
  userId: r.user_id,
  name: r.name,
  email: r.email,
  timezone: r.timezone,
  currency: r.currency,
  rateCents: r.rate_cents,
  lessonMinutes: r.lesson_minutes,
  meetingUrl: r.meeting_url,
  paymentNote: r.payment_note,
  phone: r.phone,
  calendarToken: r.calendar_token,
  onboardedAt: date(r.onboarded_at),
  createdAt: new Date(r.created_at),
});

export const toParent = (r: ParentRow): Parent => ({
  id: r.id,
  tutorId: r.tutor_id,
  name: r.name,
  email: r.email,
  phone: r.phone,
  portalToken: r.portal_token,
  createdAt: new Date(r.created_at),
});

export const toStudent = (r: StudentRow): Student => ({
  id: r.id,
  tutorId: r.tutor_id,
  parentId: r.parent_id,
  name: r.name,
  subject: r.subject,
  hue: r.hue,
  rateCents: r.rate_cents,
  lessonMinutes: r.lesson_minutes,
  meetingUrl: r.meeting_url,
  notes: r.notes,
  studentToken: r.student_token,
  billing: r.billing,
  monthlyCents: r.monthly_cents,
  billedThrough: r.billed_through,
  archivedAt: date(r.archived_at),
  createdAt: new Date(r.created_at),
});

export const toLesson = (r: LessonRow): Lesson => ({
  id: r.id,
  tutorId: r.tutor_id,
  studentId: r.student_id,
  startsAt: new Date(r.starts_at),
  minutes: r.minutes,
  status: r.status,
  topic: r.topic,
  summary: r.summary,
  homework: r.homework,
  privateNotes: r.private_notes,
  priceCents: r.price_cents,
  charged: r.charged,
  meetingUrl: r.meeting_url,
  seriesId: r.series_id,
  groupId: r.group_id ?? null,
  groupSessionId: r.group_session_id ?? null,
  createdAt: new Date(r.created_at),
  updatedAt: new Date(r.updated_at),
});

export const toGroup = (r: GroupRow): Group => ({
  id: r.id,
  tutorId: r.tutor_id,
  name: r.name,
  subject: r.subject,
  hue: r.hue,
  priceCents: r.price_cents,
  lessonMinutes: r.lesson_minutes,
  meetingUrl: r.meeting_url,
  createdAt: new Date(r.created_at),
});

export const toMaterial = (r: MaterialRow): Material => ({
  id: r.id,
  tutorId: r.tutor_id,
  studentId: r.student_id,
  groupId: r.group_id ?? null,
  lessonId: r.lesson_id,
  setId: r.set_id ?? null,
  kind: r.kind,
  title: r.title,
  url: r.url,
  body: r.body,
  storageKey: r.storage_key,
  fileName: r.file_name,
  mimeType: r.mime_type,
  sizeBytes: r.size_bytes,
  fromFamily: r.from_family,
  shared: r.shared,
  createdAt: new Date(r.created_at),
});

/** A lesson on the materials shelf: files the tutor uploaded together, with a title and a few words. */
export type MaterialSet = {
  id: string;
  studentId: string | null;
  groupId: string | null;
  title: string;
  description: string | null;
  createdAt: Date;
};

export const toMaterialSet = (r: MaterialSetRow): MaterialSet => ({
  id: r.id,
  studentId: r.student_id,
  groupId: r.group_id,
  title: r.title,
  description: r.description,
  createdAt: new Date(r.created_at),
});

export const toTransaction = (r: TransactionRow): Transaction => ({
  id: r.id,
  tutorId: r.tutor_id,
  studentId: r.student_id,
  kind: r.kind,
  amountCents: r.amount_cents,
  occurredOn: r.occurred_on,
  method: r.method,
  note: r.note,
  period: r.period,
  createdAt: new Date(r.created_at),
});

/** A tutor's public profile, as the tutor edits it. */
export type TutorProfile = {
  tutorId: string;
  /** The end of the public address: /t/<slug>. */
  slug: string;
  displayName: string;
  headline: string | null;
  about: string | null;
  photoKey: string | null;
  languages: string[];
  online: boolean;
  inPerson: boolean;
  city: string | null;
  showTimezone: boolean;
  /** The tutor's own switch. */
  published: boolean;
  /** The site owner has approved this tutor. Listed means published and approved. */
  approved: boolean;
};

export const toTutorProfile = (r: TutorProfileRow): TutorProfile => ({
  tutorId: r.tutor_id,
  slug: r.slug,
  displayName: r.display_name,
  headline: r.headline,
  about: r.about,
  photoKey: r.photo_key,
  languages: r.languages ?? [],
  online: r.online,
  inPerson: r.in_person,
  city: r.city,
  showTimezone: r.show_timezone,
  published: r.published,
  approved: r.approved_at !== null,
});

export type TutorCourse = {
  id: string;
  title: string;
  subject: string;
  level: string | null;
  format: TutorCourseRow["format"];
  minutes: number | null;
  /** The price of one lesson, or null when the tutor does not state it. */
  priceCents: number | null;
  description: string | null;
  position: number;
  /** Kept by the tutor, left off the public page. */
  hidden: boolean;
};

export const toTutorCourse = (r: TutorCourseRow): TutorCourse => ({
  id: r.id,
  title: r.title,
  subject: r.subject,
  level: r.level,
  format: r.format,
  minutes: r.minutes,
  priceCents: r.price_cents,
  description: r.description,
  position: r.position,
  hidden: r.hidden,
});

/** A request a visitor sent from the tutor's public page. */
export type Enquiry = {
  id: string;
  /** The course asked about, while the tutor still lists it. */
  courseId: string | null;
  /** Its title when the request was sent. */
  courseTitle: string | null;
  fromName: string;
  email: string | null;
  phone: string | null;
  forWhom: EnquiryRow["for_whom"];
  /** The child's first name, when the request is for a child and they gave it. */
  studentName: string | null;
  message: string;
  status: EnquiryRow["status"];
  /** The student this request became. */
  studentId: string | null;
  createdAt: Date;
  /** Sent from a parent's or student's account. Adding it as a student puts the page on that account. */
  accountKind: EnquiryRow["account_kind"];
};

export const toEnquiry = (r: EnquiryRow): Enquiry => ({
  id: r.id,
  courseId: r.course_id,
  courseTitle: r.course_title,
  fromName: r.from_name,
  email: r.email,
  phone: r.phone,
  forWhom: r.for_whom,
  studentName: r.student_name,
  message: r.message,
  status: r.status,
  studentId: r.student_id,
  createdAt: new Date(r.created_at),
  accountKind: r.account_kind ?? null,
});
