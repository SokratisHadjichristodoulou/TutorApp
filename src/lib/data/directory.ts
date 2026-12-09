import {
  toEnquiry,
  toTutorCourse,
  toTutorProfile,
  type Enquiry,
  type TutorCourse,
  type TutorProfile,
} from "@/lib/db/schema";
import type { PublicTutor } from "@/lib/data/find";
import { getUser } from "@/lib/session";
import { maybe, must } from "@/lib/supabase/must";
import { createClient } from "@/lib/supabase/browser";

/**
 * What the signed-in tutor reads of the directory: their own profile, courses and requests,
 * under row level security like everything else a tutor reads. What the public reads is in
 * src/lib/data/find.ts.
 */
const PROFILE =
  "tutor_id, slug, display_name, headline, about, photo_key, languages, online, in_person, city, show_timezone, published, published_at, approved_at, created_at, updated_at";
// Every column a tutor may read: the sender's key is not among them.
const ENQUIRY =
  "id, tutor_id, course_id, course_title, from_name, email, phone, for_whom, student_name, message, status, student_id, created_at, answered_at, account_kind";

export async function myProfile(tutorId: string): Promise<TutorProfile | null> {
  const row = maybe(await createClient().from("tutor_profiles").select(PROFILE).eq("tutor_id", tutorId).maybeSingle());
  return row ? toTutorProfile(row) : null;
}

export async function myCourses(tutorId: string): Promise<TutorCourse[]> {
  const rows = must(
    await createClient().from("tutor_courses").select("*").eq("tutor_id", tutorId).order("position").order("created_at"),
  );
  return rows.map(toTutorCourse);
}

/** The tutor's requests, newest first. Declined and spam ones are removed after a while. */
export async function listEnquiries(tutorId: string): Promise<Enquiry[]> {
  const rows = must(
    await createClient()
      .from("enquiries")
      .select(ENQUIRY)
      .eq("tutor_id", tutorId)
      .order("created_at", { ascending: false })
      .limit(200),
  );
  return rows.map(toEnquiry);
}

/** Requests still waiting for an answer, newest first. */
export async function newEnquiries(tutorId: string): Promise<Enquiry[]> {
  const rows = must(
    await createClient()
      .from("enquiries")
      .select(ENQUIRY)
      .eq("tutor_id", tutorId)
      .eq("status", "new")
      .order("created_at", { ascending: false })
      .limit(50),
  );
  return rows.map(toEnquiry);
}

/** A profile and its visible courses as the public page would show them. */
export function asPublicTutor(
  profile: TutorProfile,
  courses: TutorCourse[],
  tutor: { currency: string; timezone: string },
): PublicTutor {
  return {
    slug: profile.slug,
    name: profile.displayName,
    headline: profile.headline,
    about: profile.about,
    photo: profile.photoKey,
    languages: profile.languages,
    online: profile.online,
    inPerson: profile.inPerson,
    city: profile.inPerson ? profile.city : null,
    currency: tutor.currency,
    timezone: profile.showTimezone && profile.online ? tutor.timezone : null,
    courses: courses
      .filter((course) => !course.hidden)
      .map((course) => ({
        id: course.id,
        title: course.title,
        subject: course.subject,
        level: course.level,
        format: course.format,
        minutes: course.minutes,
        priceCents: course.priceCents,
        description: course.description,
        match: false,
      })),
  };
}

/**
 * The signed-in tutor's own page before it is public (/t/<slug>?preview=1): read with their
 * session, so nobody else gets anything from it. Null when signed out or when the address is
 * not theirs.
 */
export async function myPreview(slug: string): Promise<{ tutor: PublicTutor; listed: boolean } | null> {
  const user = await getUser();
  if (!user) return null;
  const supabase = createClient();
  const [profileRow, account] = await Promise.all([
    supabase.from("tutor_profiles").select(PROFILE).eq("tutor_id", user.id).eq("slug", slug).maybeSingle(),
    supabase.from("tutors").select("currency, timezone").eq("user_id", user.id).maybeSingle(),
  ]);
  const row = maybe(profileRow);
  const tutor = maybe(account);
  if (!row || !tutor) return null;
  const profile = toTutorProfile(row);
  return {
    tutor: asPublicTutor(profile, await myCourses(user.id), tutor),
    listed: profile.published && profile.approved,
  };
}
