// Database types for supabase-js, matching supabase/migrations.
// Regenerate with `npx supabase gen types typescript --linked` once the CLI is linked.

export type LessonStatus = "scheduled" | "completed" | "cancelled" | "missed";
export type MaterialKind = "file" | "link" | "note";
export type TransactionKind = "payment" | "charge";

type Table<Row, Required extends keyof Row = never> = {
  Row: Row;
  Insert: Partial<Row> & Pick<Row, Required>;
  Update: Partial<Row>;
  Relationships: [];
};

/** What kind of account a signed-in user has. Set at sign-up; existing users are tutors. */
export type AccountKind = "tutor" | "parent" | "student";

export type AccountRow = {
  user_id: string;
  kind: AccountKind;
  created_at: string;
};

/** A parent page a parent's account added ("Add to my account"), with the link it was added by. */
export type ParentLinkRow = {
  account_id: string;
  parent_id: string;
  token: string;
  created_at: string;
};

/** A student page a student's account added, with the link it was added by. */
export type StudentLinkRow = {
  account_id: string;
  student_id: string;
  token: string;
  created_at: string;
};

export type TutorRow = {
  user_id: string;
  name: string;
  email: string;
  timezone: string;
  currency: string;
  rate_cents: number;
  lesson_minutes: number;
  meeting_url: string | null;
  payment_note: string | null;
  phone: string | null;
  calendar_token: string;
  onboarded_at: string | null;
  created_at: string;
};

export type ParentRow = {
  id: string;
  tutor_id: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  portal_token: string;
  created_at: string;
};

export type StudentRow = {
  id: string;
  tutor_id: string;
  parent_id: string | null;
  name: string;
  subject: string | null;
  hue: number;
  rate_cents: number | null;
  lesson_minutes: number | null;
  meeting_url: string | null;
  notes: string | null;
  student_token: string;
  /** "lesson": each logged lesson is charged. "month": a fixed fee per month. */
  billing: Billing;
  monthly_cents: number | null;
  /** First day of the last month a monthly fee was added for. */
  billed_through: string | null;
  archived_at: string | null;
  created_at: string;
};

export type Billing = "lesson" | "month";

export type LessonRow = {
  id: string;
  tutor_id: string;
  student_id: string;
  starts_at: string;
  minutes: number;
  ends_at: string;
  status: LessonStatus;
  topic: string | null;
  summary: string | null;
  homework: string | null;
  private_notes: string | null;
  price_cents: number;
  charged: boolean;
  meeting_url: string | null;
  series_id: string | null;
  /** The group this lesson was taught to, if any. */
  group_id: string | null;
  /** Shared by the rows of one group lesson: one row per student. */
  group_session_id: string | null;
  created_at: string;
  updated_at: string;
};

export type GroupRow = {
  id: string;
  tutor_id: string;
  name: string;
  subject: string | null;
  hue: number;
  price_cents: number;
  lesson_minutes: number | null;
  meeting_url: string | null;
  created_at: string;
};

export type GroupMemberRow = {
  group_id: string;
  student_id: string;
  tutor_id: string;
  created_at: string;
};

export type MaterialRow = {
  id: string;
  tutor_id: string;
  /** Null for a group's material. */
  student_id: string | null;
  /** Set for a material shared with a whole group. */
  group_id: string | null;
  lesson_id: string | null;
  /** The lesson on the materials shelf it is filed under (material_sets), if any. */
  set_id: string | null;
  kind: MaterialKind;
  title: string;
  url: string | null;
  body: string | null;
  storage_key: string | null;
  file_name: string | null;
  mime_type: string | null;
  size_bytes: number | null;
  from_family: boolean;
  shared: boolean;
  created_at: string;
};

/** A lesson on the materials shelf: files uploaded together under one title. */
export type MaterialSetRow = {
  id: string;
  tutor_id: string;
  student_id: string | null;
  group_id: string | null;
  title: string;
  description: string | null;
  created_at: string;
};

export type TransactionRow = {
  id: string;
  tutor_id: string;
  student_id: string;
  kind: TransactionKind;
  amount_cents: number;
  occurred_on: string; // YYYY-MM-DD
  method: string | null;
  note: string | null;
  /** First day of the month a monthly fee covers; null for anything else. */
  period: string | null;
  created_at: string;
};

/** A tutor's public profile. Public only while `published` and `approved_at` are both set. */
export type TutorProfileRow = {
  tutor_id: string;
  slug: string;
  display_name: string;
  headline: string | null;
  about: string | null;
  /** A file in the public profile-photos bucket. Written by the Worker. */
  photo_key: string | null;
  languages: string[];
  online: boolean;
  in_person: boolean;
  city: string | null;
  show_timezone: boolean;
  published: boolean;
  published_at: string | null;
  /** Set once by the site owner. */
  approved_at: string | null;
  created_at: string;
  updated_at: string;
};

export type TutorCourseRow = {
  id: string;
  tutor_id: string;
  title: string;
  subject: string;
  level: string | null;
  format: "one_to_one" | "group" | "either";
  minutes: number | null;
  price_cents: number | null;
  description: string | null;
  position: number;
  hidden: boolean;
  created_at: string;
  updated_at: string;
};

/** A request a visitor sent from a tutor's public page. The sender's key is never readable. */
export type EnquiryRow = {
  id: string;
  tutor_id: string;
  course_id: string | null;
  course_title: string | null;
  from_name: string;
  email: string | null;
  phone: string | null;
  for_whom: "me" | "child";
  student_name: string | null;
  message: string;
  status: "new" | "accepted" | "declined" | "spam";
  student_id: string | null;
  created_at: string;
  answered_at: string | null;
  /** Sent from a parent's or student's account: which kind. Tutors never see the account itself. */
  account_kind: "parent" | "student" | null;
};

export type Database = {
  public: {
    Tables: {
      accounts: Table<AccountRow, "user_id" | "kind">;
      parent_links: Table<ParentLinkRow, "account_id" | "parent_id" | "token">;
      student_links: Table<StudentLinkRow, "account_id" | "student_id" | "token">;
      tutors: Table<TutorRow, "user_id" | "name" | "email" | "calendar_token">;
      parents: Table<ParentRow, "tutor_id" | "portal_token">;
      students: Table<StudentRow, "tutor_id" | "name" | "student_token">;
      groups: Table<GroupRow, "tutor_id" | "name">;
      group_members: Table<GroupMemberRow, "group_id" | "student_id" | "tutor_id">;
      // ends_at is written by a trigger; the value sent is ignored.
      lessons: Table<LessonRow, "tutor_id" | "student_id" | "starts_at" | "minutes" | "ends_at">;
      materials: Table<MaterialRow, "tutor_id" | "kind" | "title">;
      material_sets: Table<MaterialSetRow, "tutor_id" | "title">;
      transactions: Table<
        TransactionRow,
        "tutor_id" | "student_id" | "kind" | "amount_cents" | "occurred_on"
      >;
      tutor_profiles: Table<TutorProfileRow, "tutor_id" | "slug" | "display_name">;
      tutor_courses: Table<TutorCourseRow, "tutor_id" | "title" | "subject">;
      // Created only by the Worker (record_enquiry); a tutor reads, answers and deletes.
      enquiries: Table<EnquiryRow, never>;
    };
    Views: { [_ in never]: never };
    Functions: {
      bill_my_monthly_fees: { Args: Record<string, never>; Returns: number };
    };
    Enums: {
      lesson_status: LessonStatus;
      material_kind: MaterialKind;
      transaction_kind: TransactionKind;
    };
    CompositeTypes: { [_ in never]: never };
  };
};
