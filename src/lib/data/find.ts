import { isSlug, LANGUAGES, searchTerms, type CourseFormat } from "@/lib/directory";
import { supabaseAnonKey, supabaseUrl } from "@/lib/env";

/* ---------------------------------------------------------------------------------------------- */
/* What everyone can read                                                                         */
/* ---------------------------------------------------------------------------------------------- */

/**
 * The public pages (/find and /t/<name>) ask the database directly, as nobody: the publishable
 * key opens exactly two functions there, find_tutors and tutor_page, and those return only
 * listed profiles and their public fields. No Worker is involved, so a search costs the site
 * nothing. Written with plain `fetch` so these pages do not load the Supabase client.
 */
async function ask<T>(name: "find_tutors" | "tutor_page", args: Record<string, unknown>): Promise<T> {
  const response = await fetch(`${supabaseUrl()}/rest/v1/rpc/${name}`, {
    method: "POST",
    headers: { apikey: supabaseAnonKey(), "Content-Type": "application/json" },
    body: JSON.stringify(args),
  });
  if (!response.ok) throw new Error(`Could not load the page (${response.status})`);
  return response.json() as Promise<T>;
}

export type PublicCourse = {
  id: string;
  title: string;
  subject: string;
  level: string | null;
  format: CourseFormat;
  minutes: number | null;
  priceCents: number | null;
  /** Only on the tutor's own page; search results leave it out. */
  description: string | null;
  /** The search words were found in this course. */
  match: boolean;
};

export type PublicTutor = {
  slug: string;
  name: string;
  headline: string | null;
  about: string | null;
  photo: string | null;
  languages: string[];
  online: boolean;
  inPerson: boolean;
  city: string | null;
  currency: string;
  /** Shown for online lessons, when the tutor allows it. */
  timezone: string | null;
  courses: PublicCourse[];
};

type Row = Record<string, unknown>;
const text = (value: unknown) => (typeof value === "string" && value ? value : null);
const whole = (value: unknown) => (typeof value === "number" && Number.isFinite(value) ? value : null);

const toPublicCourse = (c: Row): PublicCourse => ({
  id: String(c.id),
  title: String(c.title),
  subject: String(c.subject),
  level: text(c.level),
  format: (text(c.format) ?? "one_to_one") as CourseFormat,
  minutes: whole(c.minutes),
  priceCents: whole(c.price_cents),
  description: text(c.description),
  match: c.match === true,
});

const toPublicTutor = (t: Row): PublicTutor => ({
  slug: String(t.slug),
  name: String(t.name),
  headline: text(t.headline),
  about: text(t.about),
  photo: text(t.photo),
  languages: Array.isArray(t.languages) ? t.languages.filter((l): l is string => typeof l === "string") : [],
  online: t.online === true,
  inPerson: t.in_person === true,
  city: text(t.city),
  currency: text(t.currency) ?? "EUR",
  timezone: text(t.timezone),
  courses: Array.isArray(t.courses) ? (t.courses as Row[]).map(toPublicCourse) : [],
});

export type TutorSearch = {
  /** What the visitor typed. */
  query: string;
  online: boolean;
  inPerson: boolean;
  city: string;
  language: string;
};

/** The search a /find address stands for: /find?q=maths&online=1&near=1&city=Nicosia&lang=Greek. */
export function readSearch(query: URLSearchParams): TutorSearch {
  const language = query.get("lang") ?? "";
  return {
    query: (query.get("q") ?? "").trim().slice(0, 120),
    online: query.get("online") === "1",
    inPerson: query.get("near") === "1",
    city: (query.get("city") ?? "").trim().slice(0, 80),
    language: (LANGUAGES as readonly string[]).includes(language) ? language : "",
  };
}

export function searchHref(search: TutorSearch): string {
  const query = new URLSearchParams();
  if (search.query.trim()) query.set("q", search.query.trim());
  if (search.online) query.set("online", "1");
  if (search.inPerson) query.set("near", "1");
  if (search.inPerson && search.city.trim()) query.set("city", search.city.trim());
  if (search.language) query.set("lang", search.language);
  const text = query.toString();
  return text ? `/find?${text}` : "/find";
}

export type TutorResults = {
  tutors: PublicTutor[];
  /** There are more after these. */
  more: boolean;
  /** The most common subjects, offered when nothing was typed. */
  subjects: string[];
};

/** The search behind /find: 20 tutors from `offset`, the best matches first. */
export async function findTutors(search: TutorSearch, offset = 0): Promise<TutorResults> {
  const found = await ask<{ tutors?: Row[]; more?: boolean; subjects?: unknown[] }>("find_tutors", {
    p_terms: searchTerms(search.query),
    p_online: search.online,
    p_in_person: search.inPerson,
    p_city: search.inPerson ? search.city : "",
    p_language: search.language,
    p_offset: offset,
  });
  return {
    tutors: (found.tutors ?? []).map(toPublicTutor),
    more: found.more === true,
    subjects: (found.subjects ?? []).filter((s): s is string => typeof s === "string"),
  };
}

/** One tutor's public page, or null when no listed profile has that address. */
export async function tutorPage(slug: string): Promise<PublicTutor | null> {
  if (!isSlug(slug)) return null;
  const found = await ask<Row | null>("tutor_page", { p_slug: slug });
  return found ? toPublicTutor(found) : null;
}

/**
 * Sends a visitor's request to a tutor, through this site's Worker: it checks the form again,
 * limits how many one sender can send, and stores it for that tutor alone.
 */
export async function sendEnquiry(
  slug: string,
  input: Record<string, unknown>,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const response = await fetch(`/api/t/${slug}/enquiries`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const result = (await response.json().catch(() => null)) as { ok?: unknown; error?: unknown } | null;
  if (result?.ok === true) return { ok: true };
  if (result && typeof result.error === "string") return { ok: false, error: result.error };
  throw new Error(`Request failed (${response.status})`);
}
