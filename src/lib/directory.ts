/**
 * The tutor directory: the rules shared by the pages, the Worker and the tests. Nothing here
 * reads the browser or the database.
 *
 * A tutor's public profile lives at /t/<slug>; anyone can search the published ones at /find
 * and send the tutor a request. See supabase/migrations/20261125000100_tutor_directory.sql for
 * who can read what.
 */

/* ---------------------------------------------------------------------------------------------- */
/* Profiles and courses                                                                           */
/* ---------------------------------------------------------------------------------------------- */

/** The languages a tutor can say they teach in. A fixed list, so the search can filter on it. */
export const LANGUAGES = [
  "English",
  "Greek",
  "French",
  "German",
  "Spanish",
  "Italian",
  "Portuguese",
  "Dutch",
  "Russian",
  "Ukrainian",
  "Polish",
  "Romanian",
  "Bulgarian",
  "Turkish",
  "Arabic",
  "Hebrew",
  "Hindi",
  "Chinese",
  "Japanese",
  "Korean",
] as const;

export type CourseFormat = "one_to_one" | "group" | "either";
export const COURSE_FORMATS: { value: CourseFormat; label: string }[] = [
  { value: "one_to_one", label: "One to one" },
  { value: "group", label: "Group" },
  { value: "either", label: "Either" },
];
const FORMAT_WORDS: Record<CourseFormat, string> = {
  one_to_one: "One to one",
  group: "Group",
  either: "One to one or group",
};
export const formatWords = (format: string): string => FORMAT_WORDS[format as CourseFormat] ?? FORMAT_WORDS.one_to_one;

export const MAX_COURSES = 30;
/** Levels offered as suggestions; a tutor can type any other. */
export const LEVEL_IDEAS = ["Primary", "Secondary", "GCSE", "IGCSE", "A level", "IB SL", "IB HL", "University", "Adults", "Beginners"];

export function isSlug(value: string): boolean {
  return value.length >= 3 && value.length <= 40 && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(value);
}

// Greek names are common here, and an address must be plain letters.
const GREEK: Record<string, string> = {
  α: "a", β: "v", γ: "g", δ: "d", ε: "e", ζ: "z", η: "i", θ: "th", ι: "i", κ: "k", λ: "l", μ: "m",
  ν: "n", ξ: "x", ο: "o", π: "p", ρ: "r", σ: "s", ς: "s", τ: "t", υ: "y", φ: "f", χ: "ch", ψ: "ps", ω: "o",
};

/** Lower case, without accents: how the search compares text. Mirrors private.fold() in the database. */
export function fold(text: string): string {
  return text.normalize("NFD").replace(/\p{M}+/gu, "").toLowerCase();
}

/** A public address made from a name: "Maria Georgiou" is "maria-georgiou". */
export function slugify(name: string): string {
  const plain = [...fold(name).replace(/ου/g, "ou").replace(/αυ/g, "av").replace(/ευ/g, "ev")]
    .map((letter) => GREEK[letter] ?? letter)
    .join("");
  const slug = plain
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/-+$/, "");
  return slug.length >= 3 ? slug : slug ? `tutor-${slug}` : "tutor";
}

/** Where a profile photo is served from: a public bucket, a random file name. */
export function photoUrl(supabaseUrl: string, key: string | null | undefined): string | null {
  return key && /^[0-9a-f-]{36}\.jpg$/.test(key) ? `${supabaseUrl}/storage/v1/object/public/profile-photos/${key}` : null;
}

/** The lowest stated price among the courses shown, or null when none states one. */
export function priceFrom(courses: { priceCents: number | null }[]): number | null {
  const prices = courses.flatMap((course) => (course.priceCents === null ? [] : [course.priceCents]));
  return prices.length > 0 ? Math.min(...prices) : null;
}

/* ---------------------------------------------------------------------------------------------- */
/* Search                                                                                         */
/* ---------------------------------------------------------------------------------------------- */

// Words that say nothing about the subject. The database matches every word, so "maths for
// GCSE" must not look for a tutor who wrote "for".
const FILLER = new Set(
  "a an and at for in of on or the to with i my me need want find looking tutor tutors tutoring teacher teachers lesson lessons class classes course courses help learn private".split(" "),
);

// Other ways people write the same thing. Each line is one meaning; a word on it is looked for
// in every spelling on it. Words are matched from their start, so "chem" already finds
// "chemistry" and needs no line here. Written folded (lower case, no accents).
const SAME: string[][] = [
  ["maths", "math", "mathematics", "μαθηματικα"],
  ["physics", "φυσικη"],
  ["chemistry", "χημεια"],
  ["biology", "βιολογια"],
  ["english", "αγγλικα"],
  ["greek", "ελληνικα"],
  ["french", "francais", "γαλλικα"],
  ["german", "deutsch", "γερμανικα"],
  ["spanish", "espanol", "ισπανικα"],
  ["italian", "italiano", "ιταλικα"],
  ["gcse", "igcse"],
  ["alevel", "alevels", "a level"],
  ["ib", "international baccalaureate"],
  ["coding", "programming"],
  ["esl", "efl", "english as a second language"],
];
const SPELLINGS = new Map<string, string[]>();
for (const line of SAME) for (const word of line) if (!word.includes(" ")) SPELLINGS.set(word, line);

/**
 * What a visitor typed, as the words the database looks for. Each entry is one word with its
 * other spellings, joined by "|": "Maths for GCSE" is ["maths|math|mathematics|μαθηματικα",
 * "gcse|igcse"]. At most six words; filler words are dropped.
 */
export function searchTerms(query: string): string[] {
  const words = fold(query)
    .split(/[^\p{L}\p{N}]+/u)
    .filter((word) => word && word.length <= 40);
  const kept = words.filter((word) => !FILLER.has(word));
  // "a" alone is filler, but a search that is nothing but filler ("the") keeps its words.
  const terms: string[] = [];
  for (const word of kept.length > 0 ? kept : words) {
    const spellings = SPELLINGS.get(word) ?? [word];
    const term = [word, ...spellings.filter((other) => other !== word)].slice(0, 6).join("|");
    if (!terms.includes(term)) terms.push(term);
    if (terms.length === 6) break;
  }
  return terms;
}

/* ---------------------------------------------------------------------------------------------- */
/* Requests                                                                                       */
/* ---------------------------------------------------------------------------------------------- */

export type EnquiryValues = {
  name: string;
  email: string | null;
  phone: string | null;
  forWhom: "me" | "child";
  studentName: string | null;
  message: string;
  courseId: string | null;
};

export type EnquiryCheck =
  | { ok: true; values: EnquiryValues; /** Filled in by a program, not a person: answer "sent" and keep nothing. */ bot: boolean }
  | { ok: false; error: string };

export const ENQUIRY_MAX_MESSAGE = 1500;
/** A person takes longer than this to open the form and write a message. */
export const ENQUIRY_MIN_MS = 2000;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE = /^\+?[\d\s().-]{6,}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");

/**
 * Checks a request before it is sent, and again in the Worker before it is stored. `website` is
 * a field people never see; `took` is how long the form was open, in milliseconds.
 */
export function checkEnquiry(input: Record<string, unknown>): EnquiryCheck {
  const name = text(input.name);
  const email = text(input.email);
  const phone = text(input.phone);
  const message = text(input.message).replace(/\r\n/g, "\n");
  const forWhom = input.forWhom === "child" ? "child" : "me";
  const studentName = forWhom === "child" ? text(input.studentName) : "";
  const courseId = text(input.courseId);

  if (!name) return { ok: false, error: "Tell the tutor your name." };
  if (name.length > 80) return { ok: false, error: "Keep your name under 80 characters." };
  if (!email && !phone) return { ok: false, error: "Leave an email address or a phone number, so the tutor can reply." };
  if (email && (email.length > 160 || !EMAIL.test(email))) return { ok: false, error: "That email address doesn't look right." };
  if (phone && (phone.length > 32 || !PHONE.test(phone)))
    return { ok: false, error: "Use a phone number with the country code, like +357 99 123456." };
  if (studentName.length > 80) return { ok: false, error: "Keep the name under 80 characters." };
  if (message.length < 10) return { ok: false, error: "Say a little more about what you are looking for." };
  if (message.length > ENQUIRY_MAX_MESSAGE) return { ok: false, error: `Keep the message under ${ENQUIRY_MAX_MESSAGE} characters.` };
  if (/<\/?[a-z][^>]*>/i.test(message)) return { ok: false, error: "Write the message as plain text." };
  if ((message.match(/https?:\/\/|www\./gi) ?? []).length > 2) return { ok: false, error: "A message can hold two links at most." };
  if (courseId && !UUID.test(courseId)) return { ok: false, error: "That course is no longer listed." };

  const took = typeof input.took === "number" ? input.took : 0;
  return {
    ok: true,
    values: { name, email: email || null, phone: phone || null, forWhom, studentName: studentName || null, message, courseId: courseId || null },
    bot: text(input.website) !== "" || took < ENQUIRY_MIN_MS,
  };
}

/**
 * The part of a network address that stands for one sender. A whole IPv4 address; for IPv6 the
 * first half (/64), because one home is given all the addresses under it.
 */
export function senderBucket(ip: string): string {
  const address = ip.trim().toLowerCase();
  if (!address.includes(":")) return address;
  const [head, tail = ""] = address.split("::");
  const left = head ? head.split(":") : [];
  const right = tail ? tail.split(":") : [];
  const groups = address.includes("::")
    ? [...left, ...Array<string>(Math.max(0, 8 - left.length - right.length)).fill("0"), ...right]
    : left;
  return groups
    .slice(0, 4)
    .map((group) => group.replace(/^0+(?=.)/, ""))
    .join(":");
}

export type EnquiryStatus = "new" | "accepted" | "declined" | "spam";
