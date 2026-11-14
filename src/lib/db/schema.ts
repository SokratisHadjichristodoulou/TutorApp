/**
 * The shapes the app works with: camelCase, with real Date objects. Rows come
 * from Supabase in snake_case with ISO strings (src/lib/supabase/types.ts) and
 * are converted here, in one place.
 */
import type {
  LessonRow,
  LessonStatus,
  MaterialKind,
  MaterialRow,
  StudentRow,
  TransactionKind,
  TransactionRow,
  TutorRow,
} from "@/lib/supabase/types";

export type { LessonStatus } from "@/lib/supabase/types";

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
  /** How families should pay, shown on the family page. */
  paymentNote: string | null;
  calendarToken: string;
  onboardedAt: Date | null;
  createdAt: Date;
};

export type Student = {
  id: string;
  tutorId: string;
  name: string;
  subject: string | null;
  /** Index into the fixed student colour wheel. */
  hue: number;
  /** Hourly rate override; null means the tutor's default. */
  rateCents: number | null;
  lessonMinutes: number | null;
  meetingUrl: string | null;
  parentName: string | null;
  parentEmail: string | null;
  parentPhone: string | null;
  /** Private to the tutor. */
  notes: string | null;
  /** Secret for the family page. Replacing it revokes the old link. */
  portalToken: string;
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
  /** Shared with the family once the lesson is logged. */
  summary: string | null;
  homework: string | null;
  /** Never shown to the family. */
  privateNotes: string | null;
  priceCents: number;
  /** True when this lesson counts towards what the family owes. */
  charged: boolean;
  meetingUrl: string | null;
  /** Lessons created together as a weekly series share this id. */
  seriesId: string | null;
  createdAt: Date;
  updatedAt: Date;
};

export type Material = {
  id: string;
  tutorId: string;
  studentId: string;
  lessonId: string | null;
  kind: MaterialKind;
  title: string;
  url: string | null;
  body: string | null;
  storageKey: string | null;
  fileName: string | null;
  mimeType: string | null;
  sizeBytes: number | null;
  /** Uploaded through the family page. */
  fromFamily: boolean;
  /** Visible on the family page. */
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
  calendarToken: r.calendar_token,
  onboardedAt: date(r.onboarded_at),
  createdAt: new Date(r.created_at),
});

export const toStudent = (r: StudentRow): Student => ({
  id: r.id,
  tutorId: r.tutor_id,
  name: r.name,
  subject: r.subject,
  hue: r.hue,
  rateCents: r.rate_cents,
  lessonMinutes: r.lesson_minutes,
  meetingUrl: r.meeting_url,
  parentName: r.parent_name,
  parentEmail: r.parent_email,
  parentPhone: r.parent_phone,
  notes: r.notes,
  portalToken: r.portal_token,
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
  createdAt: new Date(r.created_at),
  updatedAt: new Date(r.updated_at),
});

export const toMaterial = (r: MaterialRow): Material => ({
  id: r.id,
  tutorId: r.tutor_id,
  studentId: r.student_id,
  lessonId: r.lesson_id,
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

export const toTransaction = (r: TransactionRow): Transaction => ({
  id: r.id,
  tutorId: r.tutor_id,
  studentId: r.student_id,
  kind: r.kind,
  amountCents: r.amount_cents,
  occurredOn: r.occurred_on,
  method: r.method,
  note: r.note,
  createdAt: new Date(r.created_at),
});
