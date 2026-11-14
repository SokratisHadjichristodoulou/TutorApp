import {
  boolean,
  date,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

export const lessonStatus = pgEnum("lesson_status", [
  "scheduled",
  "completed",
  "cancelled",
  "missed",
]);
export const materialKind = pgEnum("material_kind", ["file", "link", "note"]);
export const transactionKind = pgEnum("transaction_kind", ["payment", "charge"]);

const createdAt = timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

/** One row per signed-in tutor. `userId` is the Neon Auth user id. */
export const tutors = pgTable("tutors", {
  userId: text("user_id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  timezone: text("timezone").notNull().default("UTC"),
  currency: text("currency").notNull().default("EUR"),
  /** Default price of one hour, in minor units (cents). */
  rateCents: integer("rate_cents").notNull().default(0),
  lessonMinutes: integer("lesson_minutes").notNull().default(60),
  meetingUrl: text("meeting_url"),
  /** How families should pay, shown on the family page. */
  paymentNote: text("payment_note"),
  calendarToken: text("calendar_token").notNull().unique(),
  onboardedAt: timestamp("onboarded_at", { withTimezone: true }),
  createdAt,
});

export const students = pgTable(
  "students",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    tutorId: text("tutor_id")
      .notNull()
      .references(() => tutors.userId, { onDelete: "cascade" }),
    name: text("name").notNull(),
    subject: text("subject"),
    /** Index into the fixed student colour wheel. */
    hue: integer("hue").notNull().default(0),
    /** Hourly rate override; null means the tutor's default. */
    rateCents: integer("rate_cents"),
    lessonMinutes: integer("lesson_minutes"),
    meetingUrl: text("meeting_url"),
    parentName: text("parent_name"),
    parentEmail: text("parent_email"),
    parentPhone: text("parent_phone"),
    /** Private to the tutor. */
    notes: text("notes"),
    /** Secret for the family page. Rotating it revokes the old link. */
    portalToken: text("portal_token").notNull().unique(),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
    createdAt,
  },
  (t) => [index("students_tutor_idx").on(t.tutorId)],
);

export const lessons = pgTable(
  "lessons",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    tutorId: text("tutor_id")
      .notNull()
      .references(() => tutors.userId, { onDelete: "cascade" }),
    studentId: uuid("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    minutes: integer("minutes").notNull(),
    status: lessonStatus("status").notNull().default("scheduled"),
    topic: text("topic"),
    /** Shared with the family once the lesson is logged. */
    summary: text("summary"),
    homework: text("homework"),
    /** Never shown to the family. */
    privateNotes: text("private_notes"),
    priceCents: integer("price_cents").notNull().default(0),
    /** True when this lesson counts towards what the family owes. */
    charged: boolean("charged").notNull().default(false),
    meetingUrl: text("meeting_url"),
    /** Lessons created together as a weekly series share this id. */
    seriesId: uuid("series_id"),
    createdAt,
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("lessons_tutor_time_idx").on(t.tutorId, t.startsAt),
    index("lessons_student_time_idx").on(t.studentId, t.startsAt),
    index("lessons_series_idx").on(t.seriesId),
  ],
);

export const materials = pgTable(
  "materials",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    tutorId: text("tutor_id")
      .notNull()
      .references(() => tutors.userId, { onDelete: "cascade" }),
    studentId: uuid("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    lessonId: uuid("lesson_id").references(() => lessons.id, { onDelete: "set null" }),
    kind: materialKind("kind").notNull(),
    title: text("title").notNull(),
    url: text("url"),
    body: text("body"),
    storageKey: text("storage_key"),
    fileName: text("file_name"),
    mimeType: text("mime_type"),
    sizeBytes: integer("size_bytes"),
    /** Uploaded through the family page. */
    fromFamily: boolean("from_family").notNull().default(false),
    /** Visible on the family page. */
    shared: boolean("shared").notNull().default(true),
    createdAt,
  },
  (t) => [index("materials_student_idx").on(t.studentId, t.createdAt)],
);

/** Money that is not a lesson: payments received, and extra charges such as books. */
export const transactions = pgTable(
  "transactions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    tutorId: text("tutor_id")
      .notNull()
      .references(() => tutors.userId, { onDelete: "cascade" }),
    studentId: uuid("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    kind: transactionKind("kind").notNull(),
    amountCents: integer("amount_cents").notNull(),
    occurredOn: date("occurred_on").notNull(),
    method: text("method"),
    note: text("note"),
    createdAt,
  },
  (t) => [index("transactions_student_idx").on(t.studentId, t.occurredOn)],
);

export type Tutor = typeof tutors.$inferSelect;
export type Student = typeof students.$inferSelect;
export type Lesson = typeof lessons.$inferSelect;
export type Material = typeof materials.$inferSelect;
export type Transaction = typeof transactions.$inferSelect;
export type LessonStatus = (typeof lessonStatus.enumValues)[number];
