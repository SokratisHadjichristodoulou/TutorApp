/**
 * The whole server side of TutorApp: one small Cloudflare Worker.
 *
 * Pages are static files (see next.config.ts) and Cloudflare serves them without starting this
 * Worker. Signed-in tutors read and write Supabase straight from the browser, under row level
 * security. This Worker only answers what needs the service-role key:
 *
 *   GET  /api/s/<token>                  what the student page shows, with their groups (never money)
 *   GET  /api/p/<token>                  what the parent page shows (never files)
 *                                        Both only for the account that added that link, or its tutor
 *   POST /api/p/<token>/claim            a signed-in parent adds that page to their account
 *   POST /api/s/<token>/claim            a signed-in student adds that page to their account
 *   GET  /api/home                       a parent's or student's account: the pages they added,
 *                                        the requests they sent, and their family links
 *   POST /api/family/invite              a student invites a parent by email
 *   GET  /api/family/<token>             the parent's accept screen: who invited them
 *   POST /api/family/<token>/accept      the parent accepts (an account with the invited email)
 *   POST /api/family/remove              either of them ends a family link
 *   GET  /s/<token>/files/<id>           a student opens a shared file, theirs or their group's
 *   POST /api/s/<token>/uploads[/finish] a student sends a file
 *   GET  /files/<id>                     a tutor opens one of their files
 *   POST /api/uploads[/finish]           a tutor sends a file to a student or a group, or a lesson of theirs
 *   POST /api/files/delete               a tutor's deleted files leave storage
 *   GET  /cal/<token>.ics                calendar feeds
 *   POST /api/t/<slug>/enquiries         a visitor sends a request from a tutor's public page
 *   POST /api/profile-photo[/finish|/remove]  a tutor's public photo
 *
 * The public pages themselves (/find, /t/<slug>) never come here: they read the two public
 * functions of the database straight from the browser.
 *
 * It is written with plain `fetch` on purpose. Cloudflare's free plan allows about 10 ms of CPU
 * per request; a framework or the Supabase client would spend that before doing any work. Each
 * handler here is a few network calls and some string joining. Measure with `node scripts/cpu.mjs`.
 *
 * The service-role key bypasses row level security, so every handler first resolves who is
 * asking (a tutor's session, or a parent's or student's session together with the link they
 * added) and scopes each query to that one owner. A student or parent link is an invite: it opens
 * nothing until an account adds it, and then only for that account. Calendar feeds are the one
 * exception: calendar apps cannot sign in, so a feed link still works on its own.
 */
import { ENQUIRY_MIN_MS, checkEnquiry, isSlug, senderBucket } from "@/lib/directory";
import { buildCalendar, type IcsEvent } from "@/lib/ics";
import { isToken, isUuid, newToken } from "@/lib/tokens";

export type Env = {
  ASSETS: { fetch(request: Request): Promise<Response> };
  NEXT_PUBLIC_SUPABASE_URL: string;
  SUPABASE_SERVICE_ROLE_KEY: string;
};

const BUCKET = "materials";
const MAX_FILE_BYTES = 25 * 1024 * 1024;
// Profile photos are public, so they have a bucket of their own. The browser shrinks them first.
const PHOTO_BUCKET = "profile-photos";
const MAX_PHOTO_BYTES = 2 * 1024 * 1024;
const isPhotoKey = (key: unknown): key is string => typeof key === "string" && /^[0-9a-f-]{36}\.jpg$/.test(key);
const MAX_FAMILY_FILES = 200;
const INLINE = /^(application\/pdf|image\/(png|jpe?g|gif|webp))$/;

/* ---------------------------------------------------------------------------------------------- */
/* Columns. The two rules of the secret links live here: a student link never returns money, a    */
/* parent link never returns files, and neither returns the tutor's private notes.                */
/* tests/unit.test.ts checks every request these handlers make against those rules.               */
/* ---------------------------------------------------------------------------------------------- */

export const STUDENT_PAGE = {
  student: "id,tutor_id,name,subject,meeting_url,archived_at",
  tutor: "name,email,timezone,meeting_url",
  // material_sets(...): the lesson a file is filed under, its title and few words. A lesson is
  // read only through a shared file in it, so one whose files are all hidden stays off the page.
  materials:
    "id,kind,title,url,body,file_name,mime_type,size_bytes,from_family,created_at,set_id,material_sets(id,title,description)",
  // groups(name): a group lesson shows the group's name. Never the other students in it.
  // The lessons to come, soonest first: the next one leads the page, and a student's home lays
  // them all out in its calendar. A group lesson brings its group's id, for the group's link.
  nextLesson: "id,starts_at,minutes,meeting_url,group_id,groups(name)",
  homework: "id,starts_at,homework",
  // The groups the student is in: name, course and link. Never the price or the other students.
  groups: "groups(id,name,subject,meeting_url)",
  groupLessons: "id,group_id,starts_at,minutes,meeting_url",
  // What the tutor shared with those groups. Read only for groups the student is in.
  groupMaterials:
    "id,group_id,kind,title,url,body,file_name,mime_type,size_bytes,created_at,set_id,material_sets(id,title,description)",
};

export const PARENT_PAGE = {
  parent: "id,tutor_id",
  tutor: "name,email,phone,timezone,currency,payment_note",
  students: "id,name,subject,hue,student_token,billing,monthly_cents",
  lessons: "id,student_id,starts_at,minutes,status,topic,summary,homework,price_cents,charged,groups(name)",
  transactions: "id,student_id,kind,amount_cents,occurred_on,method,note,period,created_at",
};

/**
 * A parent's account home: the parent pages they added, all read at once. The same rule as a
 * parent link: money and the lesson record, never files or the tutor's private notes.
 */
export const PARENT_HOME = {
  links: "parent_id,token,parents(id,tutor_id,portal_token)",
  tutors: "user_id,name,email,phone,timezone,currency,payment_note",
  students: "id,parent_id,tutor_id,name,subject,hue,student_token,billing,monthly_cents",
  lessons: PARENT_PAGE.lessons,
  transactions: PARENT_PAGE.transactions,
};

/**
 * A student's account home lists the student pages they added, and the page reads each one through
 * /api/s/<link> as the link itself would: the same columns, so never money.
 */
export const STUDENT_HOME = {
  links: "student_id,token,students(student_token,archived_at)",
};

/**
 * The requests an account sent, on its home: to whom, about what, and whether it was answered.
 * Never the message, the contact details or how the tutor marked it: "spam" reads as waiting.
 */
export const MEMBER_REQUESTS = {
  requests: "id,tutor_id,course_title,student_name,status,created_at",
  tutors: "tutor_id,display_name,slug,published,approved_at",
};

/**
 * A student's parents and a parent's children: family_links, made by the student's invite and the
 * parent's acceptance. A linked parent sees the child's records the way a parent page shows them
 * (money and the lesson record, never files or notes), for every page the child's account holds.
 */
export const FAMILY = {
  parents: "id,parent_email,parent_name,accepted_at",
  children: "id,student_account,student_name",
  invites: "token,student_name",
  records:
    "account_id,student_id,token,students(id,tutor_id,name,subject,hue,billing,monthly_cents,student_token,archived_at)",
};

/** How many parents a student can invite, and how many children one parent's account can see. */
const MAX_FAMILY = 4;

/**
 * How many tutors' pages one account can gather. Not exported: every export of this file must be
 * a handler, or the Workers runtime refuses to start.
 */
const MAX_LINKS = 10;

/* ---------------------------------------------------------------------------------------------- */
/* Supabase over plain fetch                                                                      */
/* ---------------------------------------------------------------------------------------------- */

// A Supabase secret key (sb_secret_...) is not a JWT, so it goes on the apikey header only.
const keyHeaders = (env: Env) => ({
  apikey: env.SUPABASE_SERVICE_ROLE_KEY,
});

/** One PostgREST read, returned as the JSON text it came as. `query` is already URL-encoded. */
async function restText(env: Env, query: string): Promise<string> {
  const response = await fetch(`${env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/${query}`, { headers: keyHeaders(env) });
  if (!response.ok) throw new Error(`Database read failed (${response.status})`);
  return response.text();
}

async function rest<T>(env: Env, query: string): Promise<T[]> {
  return JSON.parse(await restText(env, query)) as T[];
}

/**
 * Every row of a read that can pass the API's 1000-row page, as one JSON array text. The pages
 * are joined as text: a long lesson history is never parsed here, only passed on.
 */
async function restAllText(env: Env, query: string): Promise<string> {
  const size = 1000;
  const pages: string[] = [];
  for (let from = 0; ; from += size) {
    const response = await fetch(`${env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/${query}`, {
      headers: { ...keyHeaders(env), Range: `${from}-${from + size - 1}`, Prefer: "count=exact" },
    });
    if (!response.ok) throw new Error(`Database read failed (${response.status})`);
    const inner = (await response.text()).trim().slice(1, -1);
    if (inner) pages.push(inner);
    // Content-Range: 0-999/2345
    const total = Number(response.headers.get("content-range")?.split("/")[1]);
    if (!Number.isFinite(total) || from + size >= total) break;
  }
  return `[${pages.join(",")}]`;
}

async function insertMaterial(env: Env, row: Record<string, unknown>): Promise<void> {
  const response = await fetch(`${env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/materials`, {
    method: "POST",
    headers: { ...keyHeaders(env), "Content-Type": "application/json", Prefer: "return=minimal" },
    body: JSON.stringify(row),
  });
  // 409: this object was already recorded (a double submit). Nothing more to do.
  if (!response.ok && response.status !== 409) throw new Error(`Database write failed (${response.status})`);
}

const storage = (env: Env, path: string, init?: RequestInit) =>
  fetch(`${env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/${path}`, {
    ...init,
    headers: { ...keyHeaders(env), "Content-Type": "application/json", ...init?.headers },
  });

/** A URL the browser can PUT one file to. The bucket itself enforces the 25 MB limit. */
async function signUpload(env: Env, key: string, bucket = BUCKET): Promise<string> {
  const response = await storage(env, `object/upload/sign/${bucket}/${key}`, { method: "POST", body: "{}" });
  if (!response.ok) throw new Error(`Could not prepare the upload (${response.status})`);
  const { url } = (await response.json()) as { url: string };
  return `${env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1${url}`;
}

async function signDownload(env: Env, key: string, fileName: string, inline: boolean): Promise<string> {
  const response = await storage(env, `object/sign/${BUCKET}/${key}`, {
    method: "POST",
    body: JSON.stringify({ expiresIn: 120 }),
  });
  if (!response.ok) throw new Error(`Could not open the file (${response.status})`);
  const { signedURL } = (await response.json()) as { signedURL: string };
  const download = inline ? "" : `&download=${encodeURIComponent(fileName)}`;
  return `${env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1${signedURL}${download}`;
}

/** Size and stored content type of an uploaded object, or null when it is not there. */
async function objectInfo(env: Env, key: string, bucket = BUCKET): Promise<{ size: number; contentType: string } | null> {
  const response = await storage(env, `object/info/${bucket}/${key}`);
  if (!response.ok) return null;
  const info = (await response.json()) as {
    size?: number;
    content_type?: string;
    contentType?: string;
    metadata?: { size?: number; mimetype?: string };
  };
  const size = info.size ?? info.metadata?.size;
  if (typeof size !== "number") return null;
  const contentType = info.content_type ?? info.contentType ?? info.metadata?.mimetype;
  return { size, contentType: (contentType ?? "application/octet-stream").slice(0, 200) };
}

async function deleteObjects(env: Env, keys: string[], bucket = BUCKET): Promise<void> {
  for (let i = 0; i < keys.length; i += 100) {
    await storage(env, `object/${bucket}`, {
      method: "DELETE",
      body: JSON.stringify({ prefixes: keys.slice(i, i + 100) }),
    });
  }
}

/* ---------------------------------------------------------------------------------------------- */
/* File names and keys                                                                            */
/* ---------------------------------------------------------------------------------------------- */

export function cleanFileName(name: string): string {
  const trimmed = name.normalize("NFC").replace(/[\u0000-\u001f\u007f/\\]/g, "").trim();
  return (trimmed || "file").slice(-180);
}

/** Whose a file is: a student's (their id), or a whole group's. */
export type FileOwner = string | { groupId: string };

const ownerPath = (tutorId: string, owner: FileOwner) =>
  typeof owner === "string" ? `t/${tutorId}/s/${owner}/` : `t/${tutorId}/g/${owner.groupId}/`;

export function newStorageKey(tutorId: string, owner: FileOwner, fileName: string): string {
  // Storage keys must be plain ASCII; the real name is kept in the database.
  const safe = cleanFileName(fileName)
    .normalize("NFKD")
    .replace(/[^\w.\-]+/g, "_")
    .replace(/_+/g, "_")
    .slice(-80);
  return `${ownerPath(tutorId, owner)}${crypto.randomUUID()}/${safe || "file"}`;
}

/** Whether a storage key is this tutor's: one student's or group's, or with no owner given, any. */
export function keyBelongsTo(key: string, tutorId: string, owner?: FileOwner): boolean {
  const fits = owner
    ? key.startsWith(ownerPath(tutorId, owner))
    : key.startsWith(`t/${tutorId}/s/`) || key.startsWith(`t/${tutorId}/g/`);
  return fits && !key.includes("..") && /^[\w.\-/]+$/.test(key);
}

/* ---------------------------------------------------------------------------------------------- */
/* Who is asking                                                                                  */
/* ---------------------------------------------------------------------------------------------- */

/**
 * The access token of the signed-in tutor: from the Authorization header (calls made by the app)
 * or from the session cookie the Supabase browser client keeps (a plain link to /files/<id>).
 */
export function accessToken(request: Request): string | null {
  const bearer = request.headers.get("authorization");
  if (bearer?.toLowerCase().startsWith("bearer ")) return bearer.slice(7).trim() || null;

  // sb-<project>-auth-token, or split over sb-<project>-auth-token.0, .1, ...
  const chunks: [number, string][] = [];
  for (const part of (request.headers.get("cookie") ?? "").split(";")) {
    const eq = part.indexOf("=");
    if (eq < 0) continue;
    const match = /^sb-[a-z0-9]+-auth-token(?:\.(\d+))?$/.exec(part.slice(0, eq).trim());
    if (match) chunks.push([Number(match[1] ?? 0), part.slice(eq + 1).trim()]);
  }
  if (chunks.length === 0) return null;
  try {
    let value = decodeURIComponent(chunks.sort((a, b) => a[0] - b[0]).map((c) => c[1]).join(""));
    if (value.startsWith("base64-")) {
      const base64 = value.slice(7).replace(/-/g, "+").replace(/_/g, "/");
      value = new TextDecoder().decode(Uint8Array.from(atob(base64), (c) => c.charCodeAt(0)));
    }
    const session = JSON.parse(value) as { access_token?: unknown };
    return typeof session.access_token === "string" ? session.access_token : null;
  } catch {
    return null;
  }
}

type SignedIn = { id: string; email: string; name: string };

/** Who is signed in, checked with Supabase Auth. Null when signed out or expired. */
async function signedIn(request: Request, env: Env): Promise<SignedIn | null> {
  const token = accessToken(request);
  if (!token) return null;
  const response = await fetch(`${env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/user`, {
    headers: { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: `Bearer ${token}` },
  });
  if (!response.ok) return null;
  const user = (await response.json()) as { id?: unknown; email?: unknown; user_metadata?: { name?: unknown } };
  if (typeof user.id !== "string" || !isUuid(user.id)) return null;
  const email = typeof user.email === "string" ? user.email : "";
  const named = typeof user.user_metadata?.name === "string" ? user.user_metadata.name.trim() : "";
  return { id: user.id, email, name: (named || email.split("@")[0]).slice(0, 80) };
}

/** The id of the signed-in user (a tutor, for the tutor endpoints). Null when signed out or expired. */
async function tutorId(request: Request, env: Env): Promise<string | null> {
  return (await signedIn(request, env))?.id ?? null;
}

type StudentRef = { id: string; tutor_id: string };

/** The student a secret link belongs to. Archived students have no page. */
async function studentByToken(env: Env, token: string): Promise<StudentRef | null> {
  if (!isToken(token)) return null;
  const rows = await rest<StudentRef & { archived_at: string | null }>(
    env,
    `students?student_token=eq.${token}&select=id,tutor_id,archived_at&limit=1`,
  );
  return rows[0] && !rows[0].archived_at ? rows[0] : null;
}

/**
 * The student or parent record whose link `token` the signed-in `user` added to their account, as
 * long as it is still that record's current link. Null when they have not added it.
 */
async function heldBy(
  env: Env,
  user: string,
  table: "student_links" | "parent_links",
  token: string,
): Promise<string | null> {
  const column = table === "student_links" ? "student_id" : "parent_id";
  const rows = await rest<Record<string, string>>(env, `${table}?account_id=eq.${user}&token=eq.${token}&select=${column}&limit=1`);
  return rows[0]?.[column] ?? null;
}

/* ---------------------------------------------------------------------------------------------- */
/* Responses                                                                                      */
/* ---------------------------------------------------------------------------------------------- */

const PRIVATE = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer" };

const jsonText = (body: string, status = 200) =>
  new Response(body, { status, headers: { ...PRIVATE, "Content-Type": "application/json; charset=utf-8" } });
const ok = (data: unknown) => jsonText(JSON.stringify({ ok: true, data }));
const fail = (error: string, status = 200) => jsonText(JSON.stringify({ ok: false, error }), status);
const notFound = () => new Response("Not found", { status: 404, headers: PRIVATE });
const redirect = (location: string) => new Response(null, { status: 302, headers: { ...PRIVATE, Location: location } });

async function readJson(request: Request): Promise<Record<string, unknown>> {
  try {
    const body: unknown = await request.json();
    return body && typeof body === "object" ? (body as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

/** A write must come from this site's own pages, not from a form on another site. */
function sameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  return !origin || origin === new URL(request.url).origin;
}

/* ---------------------------------------------------------------------------------------------- */
/* The student page and the parent page                                                           */
/* ---------------------------------------------------------------------------------------------- */

/**
 * The student page, for the student account that added this link, or the tutor previewing it.
 * Signed out (401) the page shows the invite to sign in; signed in to an account that has not
 * added it (403), the page adds it, if the account is a student's and nobody else has.
 */
async function studentPage(env: Env, request: Request, token: string): Promise<Response> {
  if (!isToken(token)) return notFound();
  const user = await tutorId(request, env);
  if (!user) return fail("Sign in to see this page.", 401);
  const [students, held] = await Promise.all([
    rest<{
      id: string;
      tutor_id: string;
      name: string;
      subject: string | null;
      meeting_url: string | null;
      archived_at: string | null;
    }>(env, `students?student_token=eq.${token}&select=${STUDENT_PAGE.student}&limit=1`),
    heldBy(env, user, "student_links", token),
  ]);
  const student = students[0];
  if (!student || student.archived_at) return notFound();
  if (held !== student.id && student.tutor_id !== user) return fail("This page is not on your account.", 403);
  const shown = { name: student.name, subject: student.subject, meeting_url: student.meeting_url };

  const now = encodeURIComponent(new Date().toISOString());
  const mine = `student_id=eq.${student.id}`;
  const [tutors, materials, next, homework, groups, groupLessons] = await Promise.all([
    restText(env, `tutors?user_id=eq.${student.tutor_id}&select=${STUDENT_PAGE.tutor}&limit=1`),
    restText(env, `materials?${mine}&shared=is.true&select=${STUDENT_PAGE.materials}&order=created_at.desc&limit=500`),
    restText(env, `lessons?${mine}&status=eq.scheduled&ends_at=gt.${now}&select=${STUDENT_PAGE.nextLesson}&order=starts_at&limit=40`),
    restText(env, `lessons?${mine}&status=eq.completed&homework=not.is.null&select=${STUDENT_PAGE.homework}&order=starts_at.desc&limit=1`),
    restText(env, `group_members?${mine}&select=${STUDENT_PAGE.groups}&order=created_at`),
    restText(env, `lessons?${mine}&group_id=not.is.null&status=eq.scheduled&ends_at=gt.${now}&select=${STUDENT_PAGE.groupLessons}&order=starts_at&limit=50`),
  ]);
  if (tutors.trim() === "[]") return notFound();
  // Only now are the student's groups known; their materials are read for those groups alone.
  const groupIds = (JSON.parse(groups) as { groups: { id?: unknown } | null }[])
    .map((row) => row.groups?.id)
    .filter((id): id is string => typeof id === "string" && isUuid(id));
  const groupMaterials =
    groupIds.length === 0
      ? "[]"
      : await restText(
          env,
          `materials?group_id=in.(${groupIds.join(",")})&shared=is.true&select=${STUDENT_PAGE.groupMaterials}&order=created_at.desc&limit=200`,
        );
  return jsonText(
    `{"student":${JSON.stringify(shown)},"tutors":${tutors},"materials":${materials},"nextLessons":${next},"homeworkLessons":${homework},"groups":${groups},"groupLessons":${groupLessons},"groupMaterials":${groupMaterials}}`,
  );
}

/** The parent page, for the parent account that added this link, or the tutor previewing it. */
async function parentPage(env: Env, request: Request, token: string): Promise<Response> {
  if (!isToken(token)) return notFound();
  const user = await tutorId(request, env);
  if (!user) return fail("Sign in to see this page.", 401);
  const [parents, held] = await Promise.all([
    rest<{ id: string; tutor_id: string }>(env, `parents?portal_token=eq.${token}&select=${PARENT_PAGE.parent}&limit=1`),
    heldBy(env, user, "parent_links", token),
  ]);
  const parent = parents[0];
  if (!parent) return notFound();
  if (held !== parent.id && parent.tutor_id !== user) return fail("This page is not on your account.", 403);

  const [tutors, students] = await Promise.all([
    restText(env, `tutors?user_id=eq.${parent.tutor_id}&select=${PARENT_PAGE.tutor}&limit=1`),
    rest<{ id: string }>(
      env,
      `students?parent_id=eq.${parent.id}&archived_at=is.null&select=${PARENT_PAGE.students}&order=name`,
    ),
  ]);
  if (tutors.trim() === "[]" || students.length === 0) return notFound();

  const theirs = `student_id=in.(${students.map((s) => s.id).join(",")})`;
  const [lessons, transactions] = await Promise.all([
    restAllText(env, `lessons?${theirs}&select=${PARENT_PAGE.lessons}&order=starts_at.desc,id`),
    restAllText(env, `transactions?${theirs}&select=${PARENT_PAGE.transactions}&order=created_at,id`),
  ]);
  // The parent record's id (not a secret) lets a signed-in parent's page say whether it is
  // already on their account.
  return jsonText(
    `{"parent_id":${JSON.stringify(parent.id)},"tutors":${tutors},"students":${JSON.stringify(students)},"lessons":${lessons},"transactions":${transactions}}`,
  );
}

/** What kind of account a user has. One without the row is a tutor, as every account once was. */
async function accountKindOf(env: Env, user: string): Promise<"tutor" | "parent" | "student"> {
  const rows = await rest<{ kind: string }>(env, `accounts?user_id=eq.${user}&select=kind&limit=1`);
  const kind = rows[0]?.kind;
  return kind === "parent" || kind === "student" ? kind : "tutor";
}

/**
 * Keeps a page on an account, with the link it was added by. Added again (say, after the tutor
 * sent a new link): the same row, with the new link.
 */
async function addLink(
  env: Env,
  table: "parent_links" | "student_links",
  row: { account_id: string; parent_id: string } | { account_id: string; student_id: string },
  token: string,
): Promise<Response> {
  const column = "parent_id" in row ? "parent_id" : "student_id";
  const id = "parent_id" in row ? row.parent_id : row.student_id;
  const [mine, holders] = await Promise.all([
    rest<Record<string, string>>(env, `${table}?account_id=eq.${row.account_id}&select=${column}`),
    rest<{ account_id: string; token: string }>(env, `${table}?${column}=eq.${id}&select=account_id,token`),
  ]);
  // One account per invite: once added, the link opens for nobody else. The tutor can make a new
  // link to invite someone else.
  if (holders.some((holder) => holder.account_id !== row.account_id && holder.token === token))
    return fail("This invite is already on another account. Ask your tutor for a new link.", 409);
  const added = !holders.some((holder) => holder.account_id === row.account_id && holder.token === token);
  if (!mine.some((link) => link[column] === id) && mine.length >= MAX_LINKS)
    return fail(`An account can hold up to ${MAX_LINKS} tutors' pages. Remove one first.`);
  // Another account that held an older link of this record: the tutor has invited someone else
  // since, so it leaves that account rather than waiting there as a replaced link.
  if (holders.some((holder) => holder.account_id !== row.account_id)) {
    const cleared = await fetch(
      `${env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/${table}?${column}=eq.${id}&account_id=neq.${row.account_id}&token=neq.${token}`,
      { method: "DELETE", headers: keyHeaders(env) },
    );
    if (!cleared.ok) throw new Error(`Database write failed (${cleared.status})`);
  }
  const response = await fetch(`${env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/${table}?on_conflict=account_id,${column}`, {
    method: "POST",
    headers: {
      ...keyHeaders(env),
      "Content-Type": "application/json",
      Prefer: "resolution=merge-duplicates,return=minimal",
    },
    body: JSON.stringify({ ...row, token }),
  });
  if (!response.ok) throw new Error(`Database write failed (${response.status})`);
  // Whether it is new to the account: a first visit then goes on to the account's home.
  return ok({ added });
}

/**
 * A signed-in parent adds a parent page to their account. Holding the link is the proof the
 * tutor sent it; the link is kept with the row, so replacing it on the tutor's side ends this too.
 */
async function claimParentPage(env: Env, request: Request, token: string): Promise<Response> {
  if (!isToken(token)) return notFound();
  const user = await tutorId(request, env);
  if (!user) return fail("Sign in to your parent account first.", 401);
  if ((await accountKindOf(env, user)) !== "parent") return fail("Only a parent's account can add this page.");
  const parents = await rest<{ id: string }>(env, `parents?portal_token=eq.${token}&select=id&limit=1`);
  const parent = parents[0];
  if (!parent) return fail("This link is no longer active. Ask your tutor for a new one.");
  return addLink(env, "parent_links", { account_id: user, parent_id: parent.id }, token);
}

/** The same for a signed-in student and their student page. */
async function claimStudentPage(env: Env, request: Request, token: string): Promise<Response> {
  if (!isToken(token)) return notFound();
  const user = await tutorId(request, env);
  if (!user) return fail("Sign in to your student account first.", 401);
  if ((await accountKindOf(env, user)) !== "student") return fail("Only a student's account can add this page.");
  const student = await studentByToken(env, token);
  if (!student) return fail("This link is no longer active. Ask your tutor for a new one.");
  return addLink(env, "student_links", { account_id: user, student_id: student.id }, token);
}

/**
 * A parent's account: every parent page they added, read in four requests however many tutors
 * there are (the free plan allows 50 per request). A page whose link the tutor has since replaced
 * is listed as lapsed and nothing of it is read.
 */
async function accountHome(env: Env, request: Request): Promise<Response> {
  const user = await signedIn(request, env);
  if (!user) return fail("Sign in first.", 401);
  const kind = await accountKindOf(env, user.id);
  if (kind === "student") return studentHome(env, user.id);
  if (kind !== "parent") return notFound();
  return parentHome(env, user);
}

type HomeStudent = {
  id: string;
  parent_id?: string | null;
  tutor_id: string;
  name: string;
  subject: string | null;
  hue: number;
  billing: string;
  monthly_cents: number | null;
  student_token?: string;
  family_id?: string;
};

/**
 * A parent's account, read in five rounds however many tutors and children (the free plan allows
 * 50 requests). Two ways in, both shown the same way:
 *   - the parent pages they added, from links their children's tutors sent them;
 *   - each child who invited them (family_links): every page the child's own account holds, from
 *     every tutor, even one who never sent the parent a link. A record already on one of the
 *     parent's pages is read from there only.
 * A page whose link the tutor has replaced is listed as lapsed and nothing of it is read.
 */
async function parentHome(env: Env, user: SignedIn): Promise<Response> {
  const email = user.email.toLowerCase();
  const [links, requests, children, invites] = await Promise.all([
    rest<{ parent_id: string; token: string; parents: { id: string; tutor_id: string; portal_token: string } | null }>(
      env,
      `parent_links?account_id=eq.${user.id}&select=${PARENT_HOME.links}&order=created_at&limit=${MAX_LINKS}`,
    ),
    memberRequests(env, user.id),
    rest<{ id: string; student_account: string; student_name: string }>(
      env,
      `family_links?parent_account=eq.${user.id}&select=${FAMILY.children}&order=accepted_at&limit=${MAX_FAMILY * 3}`,
    ),
    // Invites waiting for this account's address: the student sent one, the parent has not opened it.
    email
      ? rest<{ token: string; student_name: string }>(
          env,
          `family_links?parent_account=is.null&parent_email=eq.${encodeURIComponent(email)}&select=${FAMILY.invites}&order=created_at&limit=10`,
        )
      : Promise.resolve([]),
  ]);
  const live = links.filter((l) => l.parents && l.parents.portal_token === l.token && isUuid(l.parents.tutor_id));
  const lapsed = links.filter((l) => !live.includes(l)).map((l) => ({ parent_id: l.parent_id }));
  const listed = live.map((l) => ({ parent_id: l.parent_id, tutor_id: l.parents!.tutor_id, token: l.token }));
  const family = children.map((child) => ({ id: child.id, name: child.student_name }));
  const head =
    `"kind":"parent","links":${JSON.stringify(listed)},"lapsed":${JSON.stringify(lapsed)},` +
    `"requests":${JSON.stringify(requests)},"children":${JSON.stringify(family)},` +
    `"invites":${JSON.stringify(invites.map((invite) => ({ token: invite.token, student_name: invite.student_name })))}`;

  const parentIds = live.map((l) => l.parent_id);
  const childAccounts = children.map((child) => child.student_account).filter(isUuid);
  const [onPages, records] = await Promise.all([
    parentIds.length === 0
      ? Promise.resolve([] as HomeStudent[])
      : rest<HomeStudent>(env, `students?parent_id=in.(${parentIds.join(",")})&archived_at=is.null&select=${PARENT_HOME.students}&order=name`),
    childAccounts.length === 0
      ? Promise.resolve([])
      : rest<{ account_id: string; student_id: string; token: string; students: (HomeStudent & { archived_at: string | null }) | null }>(
          env,
          `student_links?account_id=in.(${childAccounts.join(",")})&select=${FAMILY.records}`,
        ),
  ]);
  const seen = new Set(onPages.map((student) => student.id));
  const fromChildren: HomeStudent[] = [];
  for (const record of records) {
    const student = record.students;
    // Only the child's current pages, each record once, and not the student's own link.
    if (!student || student.archived_at || student.student_token !== record.token || !isUuid(student.tutor_id)) continue;
    if (seen.has(student.id)) continue;
    seen.add(student.id);
    const child = children.find((c) => c.student_account === record.account_id);
    if (!child) continue;
    fromChildren.push({
      id: student.id,
      tutor_id: student.tutor_id,
      name: student.name,
      subject: student.subject,
      hue: student.hue,
      billing: student.billing,
      monthly_cents: student.monthly_cents,
      family_id: child.id,
    });
  }
  const students = [...onPages, ...fromChildren];
  const tutorIds = [...new Set([...live.map((l) => l.parents!.tutor_id), ...fromChildren.map((s) => s.tutor_id)])];
  if (students.length === 0) {
    const tutors = tutorIds.length ? await restText(env, `tutors?user_id=in.(${tutorIds.join(",")})&select=${PARENT_HOME.tutors}`) : "[]";
    return jsonText(`{${head},"tutors":${tutors},"students":[],"lessons":[],"transactions":[]}`);
  }
  const theirs = `student_id=in.(${students.map((s) => s.id).join(",")})`;
  const [tutors, lessons, transactions] = await Promise.all([
    restText(env, `tutors?user_id=in.(${tutorIds.join(",")})&select=${PARENT_HOME.tutors}`),
    restAllText(env, `lessons?${theirs}&select=${PARENT_HOME.lessons}&order=starts_at.desc,id`),
    restAllText(env, `transactions?${theirs}&select=${PARENT_HOME.transactions}&order=created_at,id`),
  ]);
  return jsonText(
    `{${head},"tutors":${tutors},"students":${JSON.stringify(students)},"lessons":${lessons},"transactions":${transactions}}`,
  );
}

/**
 * A student's account: the student pages they added, each with its link. The page then reads each
 * one through /api/s/<link>, exactly as the link would, so this answers no lessons or files itself.
 * A page whose link the tutor has replaced, or whose student is archived, is listed as lapsed.
 */
async function studentHome(env: Env, user: string): Promise<Response> {
  const [links, requests, parents] = await Promise.all([
    rest<{
      student_id: string;
      token: string;
      students: { student_token: string; archived_at: string | null } | null;
    }>(env, `student_links?account_id=eq.${user}&select=${STUDENT_HOME.links}&order=created_at&limit=${MAX_LINKS}`),
    memberRequests(env, user),
    // Their parents: the addresses they invited, and the parent's name once accepted.
    rest<{ id: string; parent_email: string; parent_name: string | null; accepted_at: string | null }>(
      env,
      `family_links?student_account=eq.${user}&select=${FAMILY.parents}&order=created_at&limit=${MAX_FAMILY}`,
    ),
  ]);
  const live = links.filter((l) => l.students && !l.students.archived_at && l.students.student_token === l.token);
  const lapsed = links.filter((l) => !live.includes(l)).map((l) => ({ student_id: l.student_id }));
  const listed = live.map((l) => ({ student_id: l.student_id, token: l.token }));
  const family = parents.map((p) => ({ id: p.id, email: p.parent_email, name: p.parent_name, accepted: p.accepted_at !== null }));
  return jsonText(JSON.stringify({ kind: "student", links: listed, lapsed, requests, parents: family }));
}

/**
 * The latest requests an account sent from tutors' pages. What a tutor did with one shows only
 * as added, declined or still waiting: one marked as spam looks like it is still waiting.
 */
async function memberRequests(env: Env, user: string) {
  const rows = await rest<{
    id: string;
    tutor_id: string;
    course_title: string | null;
    student_name: string | null;
    status: string;
    created_at: string;
  }>(env, `enquiries?account_id=eq.${user}&select=${MEMBER_REQUESTS.requests}&order=created_at.desc&limit=20`);
  const tutorIds = [...new Set(rows.map((row) => row.tutor_id))].filter(isUuid);
  const profiles =
    tutorIds.length === 0
      ? []
      : await rest<{ tutor_id: string; display_name: string; slug: string; published: boolean; approved_at: string | null }>(
          env,
          `tutor_profiles?tutor_id=in.(${tutorIds.join(",")})&select=${MEMBER_REQUESTS.tutors}`,
        );
  return rows.map((row) => {
    const profile = profiles.find((p) => p.tutor_id === row.tutor_id);
    return {
      id: row.id,
      tutor: profile?.display_name ?? null,
      // The tutor's page, while it is still listed.
      slug: profile && profile.published && profile.approved_at ? profile.slug : null,
      course: row.course_title,
      child: row.student_name,
      sent_at: row.created_at,
      answer: row.status === "accepted" ? "added" : row.status === "declined" ? "declined" : "waiting",
    };
  });
}

/* ---------------------------------------------------------------------------------------------- */
/* Family: a student invites a parent, the parent accepts                                         */
/* ---------------------------------------------------------------------------------------------- */

const FAMILY_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Writes to family_links: one PostgREST call, failing loudly. */
async function familyWrite(env: Env, method: "POST" | "PATCH" | "DELETE", query: string, body?: unknown): Promise<void> {
  const response = await fetch(`${env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/family_links${query}`, {
    method,
    headers: { ...keyHeaders(env), "Content-Type": "application/json", Prefer: "return=minimal" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!response.ok) throw new Error(`Database write failed (${response.status})`);
}

/**
 * A signed-in student invites a parent by email. The invite is a secret link the student sends
 * from their own email or WhatsApp; only a parent's account with this address can accept it.
 * Inviting the same address again makes a new link (the old one stops working).
 */
async function inviteParent(env: Env, request: Request): Promise<Response> {
  const user = await signedIn(request, env);
  if (!user) return fail("Sign in first.", 401);
  if ((await accountKindOf(env, user.id)) !== "student") return fail("Only a student's account invites a parent.");
  const input = await readJson(request);
  const email = typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
  if (email.length > 254 || !FAMILY_EMAIL.test(email)) return fail("That email address doesn't look right.");
  if (email === user.email.toLowerCase()) return fail("That is your own address. Invite your parent's.");
  const mine = await rest<{ id: string; parent_email: string; accepted_at: string | null }>(
    env,
    `family_links?student_account=eq.${user.id}&select=id,parent_email,accepted_at`,
  );
  const existing = mine.find((row) => row.parent_email === email);
  if (existing?.accepted_at) return fail("That parent is already linked to your account.");
  if (!existing && mine.length >= MAX_FAMILY) return fail(`You can invite up to ${MAX_FAMILY} parents. Remove one first.`);
  const token = newToken();
  if (existing) await familyWrite(env, "PATCH", `?id=eq.${existing.id}`, { token, student_name: user.name });
  else await familyWrite(env, "POST", "", { student_account: user.id, student_name: user.name, parent_email: email, token });
  return ok({ token });
}

/** The invite, as its accept screen needs it. Only for a parent's account with the invited address. */
async function familyInvite(env: Env, request: Request, token: string): Promise<Response> {
  if (!isToken(token)) return notFound();
  const user = await signedIn(request, env);
  if (!user) return fail("Sign in first.", 401);
  const kind = await accountKindOf(env, user.id);
  if (kind !== "parent") return jsonText(JSON.stringify({ ok: false, error: "wrong-kind", kind }), 403);
  const rows = await rest<{ student_name: string; parent_email: string; parent_account: string | null }>(
    env,
    `family_links?token=eq.${token}&select=student_name,parent_email,parent_account&limit=1`,
  );
  const invite = rows[0];
  if (!invite) return notFound();
  if (invite.parent_account && invite.parent_account !== user.id) return fail("This invite has already been accepted by another account.", 409);
  if (invite.parent_email !== user.email.toLowerCase())
    return fail("This invite was sent to another email address. Sign in with that address to accept it.", 409);
  return ok({ studentName: invite.student_name, accepted: invite.parent_account === user.id });
}

/** The parent accepts: their account must be a parent's, with the address the student invited. */
async function acceptFamily(env: Env, request: Request, token: string): Promise<Response> {
  if (!isToken(token)) return notFound();
  const user = await signedIn(request, env);
  if (!user) return fail("Sign in first.", 401);
  if ((await accountKindOf(env, user.id)) !== "parent") return fail("Only a parent's account can accept this invite.");
  const [rows, mine] = await Promise.all([
    rest<{ id: string; parent_email: string; parent_account: string | null }>(
      env,
      `family_links?token=eq.${token}&select=id,parent_email,parent_account&limit=1`,
    ),
    rest<{ id: string }>(env, `family_links?parent_account=eq.${user.id}&select=id`),
  ]);
  const invite = rows[0];
  if (!invite) return fail("This invite is no longer active. Ask for a new one.");
  if (invite.parent_account === user.id) return ok(null);
  if (invite.parent_account) return fail("This invite has already been accepted by another account.");
  if (invite.parent_email !== user.email.toLowerCase())
    return fail("This invite was sent to another email address. Sign in with that address to accept it.");
  if (mine.length >= MAX_FAMILY * 3) return fail("Your account can see up to 12 children. Remove one first.");
  await familyWrite(env, "PATCH", `?id=eq.${invite.id}&parent_account=is.null`, {
    parent_account: user.id,
    parent_name: user.name,
    accepted_at: new Date().toISOString(),
  });
  return ok(null);
}

/** Either of them ends a family link: the student removes a parent, or the parent a child. */
async function removeFamily(env: Env, request: Request): Promise<Response> {
  const user = await signedIn(request, env);
  if (!user) return fail("Sign in first.", 401);
  const input = await readJson(request);
  const id = typeof input.id === "string" && isUuid(input.id) ? input.id : null;
  if (!id) return fail("That link no longer exists.");
  await familyWrite(env, "DELETE", `?id=eq.${id}&or=(student_account.eq.${user.id},parent_account.eq.${user.id})`);
  return ok(null);
}

/* ---------------------------------------------------------------------------------------------- */
/* Files                                                                                          */
/* ---------------------------------------------------------------------------------------------- */

type FileRow = {
  storage_key: string | null;
  file_name: string | null;
  title: string;
  mime_type: string | null;
  student_id: string | null;
  group_id: string | null;
};

async function findFile(env: Env, filter: string): Promise<FileRow | undefined> {
  const rows = await rest<FileRow>(
    env,
    `materials?${filter}&select=storage_key,file_name,title,mime_type,student_id,group_id&limit=1`,
  );
  return rows[0];
}

async function sendToFile(request: Request, env: Env, file: FileRow | undefined): Promise<Response> {
  if (!file?.storage_key) return notFound();
  const download = new URL(request.url).searchParams.has("download");
  const inline = !download && INLINE.test(file.mime_type ?? "");
  return redirect(await signDownload(env, file.storage_key, file.file_name ?? file.title, inline));
}

/**
 * A student opens a shared file: one of their own, or one of a group they are in now. The secret
 * in the link is the permission.
 */
async function studentFile(env: Env, request: Request, token: string, id: string): Promise<Response> {
  if (!isUuid(id) || !isToken(token)) return notFound();
  // Signed out: the page itself, which asks them to sign in.
  const user = await tutorId(request, env);
  if (!user) return redirect(`/s/${token}`);
  const [student, held] = await Promise.all([studentByToken(env, token), heldBy(env, user, "student_links", token)]);
  if (!student || (held !== student.id && student.tutor_id !== user)) return notFound();
  // Only the files the tutor shares, and only this tutor's.
  const file = await findFile(env, `id=eq.${id}&tutor_id=eq.${student.tutor_id}&shared=is.true`);
  if (!file) return notFound();
  if (file.student_id !== student.id) {
    if (!file.group_id || !isUuid(file.group_id)) return notFound();
    const member = await rest<{ group_id: string }>(
      env,
      `group_members?group_id=eq.${file.group_id}&student_id=eq.${student.id}&select=group_id&limit=1`,
    );
    if (member.length === 0) return notFound();
  }
  return sendToFile(request, env, file);
}

/** Sends the signed-in tutor to a short-lived download link for one of their files. */
async function tutorFile(env: Env, request: Request, id: string): Promise<Response> {
  const tutor = await tutorId(request, env);
  if (!tutor) return redirect("/auth/sign-in");
  if (!isUuid(id)) return notFound();
  return sendToFile(request, env, await findFile(env, `id=eq.${id}&tutor_id=eq.${tutor}`));
}

/** Who an upload is for: a student (from the tutor, or from the student's own page), or a group. */
type UploadOwner = { tutorId: string; owner: FileOwner; fromFamily: boolean };

/** Step 1 of an upload: a short-lived URL the browser can send the file to. */
async function startUpload(env: Env, owner: UploadOwner, input: Record<string, unknown>): Promise<Response> {
  const { fileName, size } = input;
  if (typeof fileName !== "string" || !fileName || fileName.length > 300) return fail("That file can't be uploaded.");
  if (typeof size !== "number" || !Number.isInteger(size) || size <= 0) return fail("That file is empty.");
  if (size > MAX_FILE_BYTES) return fail("Files can be up to 25 MB.");

  if (owner.fromFamily && typeof owner.owner === "string") {
    const response = await fetch(
      `${env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/materials?student_id=eq.${owner.owner}&from_family=is.true&select=id`,
      { method: "HEAD", headers: { ...keyHeaders(env), Prefer: "count=exact" } },
    );
    const count = Number(response.headers.get("content-range")?.split("/")[1]);
    if (count >= MAX_FAMILY_FILES)
      return fail("This page has reached its upload limit. Ask your tutor to clear some files.");
  }

  const contentType = (typeof input.contentType === "string" && input.contentType) || "application/octet-stream";
  const key = newStorageKey(owner.tutorId, owner.owner, fileName);
  return ok({ url: await signUpload(env, key), key, contentType: contentType.slice(0, 200) });
}

/** Step 2: the file is in storage, record it against the student. */
async function finishUpload(env: Env, owner: UploadOwner, input: Record<string, unknown>): Promise<Response> {
  const { key } = input;
  if (typeof key !== "string" || !keyBelongsTo(key, owner.tutorId, owner.owner))
    return fail(
      owner.fromFamily
        ? "That upload doesn't belong to this page."
        : typeof owner.owner === "string"
          ? "That upload doesn't belong to this student."
          : "That upload doesn't belong to this group.",
    );

  // Trust what storage says about the object, not what the browser claims.
  const stored = await objectInfo(env, key);
  if (!stored) return fail("The upload didn't finish. Try again.");
  if (stored.size > MAX_FILE_BYTES) {
    await deleteObjects(env, [key]);
    return fail("Files can be up to 25 MB.");
  }

  // A tutor's file can go into one of the lessons on the same shelf: same tutor, same student or group.
  let setId: string | null = null;
  if (!owner.fromFamily && input.setId != null) {
    if (typeof input.setId !== "string" || !isUuid(input.setId)) return fail("That lesson no longer exists.");
    const shelf = typeof owner.owner === "string" ? `student_id=eq.${owner.owner}` : `group_id=eq.${owner.owner.groupId}`;
    const found = await rest<{ id: string }>(
      env,
      `material_sets?id=eq.${input.setId}&tutor_id=eq.${owner.tutorId}&${shelf}&select=id&limit=1`,
    );
    if (found.length === 0) return fail("That lesson no longer exists.");
    setId = input.setId;
  }

  const fileName = cleanFileName(typeof input.fileName === "string" ? input.fileName : "");
  await insertMaterial(env, {
    tutor_id: owner.tutorId,
    ...(typeof owner.owner === "string" ? { student_id: owner.owner } : { group_id: owner.owner.groupId }),
    ...(setId ? { set_id: setId } : {}),
    kind: "file",
    title: fileName,
    storage_key: key,
    file_name: fileName,
    mime_type: stored.contentType,
    size_bytes: stored.size,
    from_family: owner.fromFamily,
  });
  return ok(null);
}

/** Student uploads: the secret in the student's link is the permission. */
async function studentUpload(env: Env, request: Request, token: string, finish: boolean): Promise<Response> {
  if (!isToken(token)) return notFound();
  const user = await tutorId(request, env);
  if (!user) return fail("Sign in to send your work.", 401);
  // Only the student whose account holds this page sends work in through it.
  const [student, held] = await Promise.all([studentByToken(env, token), heldBy(env, user, "student_links", token)]);
  if (!student || held !== student.id) return fail("This link is no longer active. Ask your tutor for a new one.");
  const owner = { tutorId: student.tutor_id, owner: student.id, fromFamily: true };
  const input = await readJson(request);
  return finish ? finishUpload(env, owner, input) : startUpload(env, owner, input);
}

async function tutorUpload(env: Env, request: Request, finish: boolean): Promise<Response> {
  const tutor = await tutorId(request, env);
  if (!tutor) return fail("You are signed out. Sign in and try again.", 401);
  const input = await readJson(request);
  // A file for one student, or for a whole group: either way, one of this tutor's own.
  const { studentId, groupId } = input;
  let owner: UploadOwner;
  if (typeof groupId === "string") {
    if (!isUuid(groupId)) return fail("That group no longer exists.");
    const own = await rest<{ id: string }>(env, `groups?id=eq.${groupId}&tutor_id=eq.${tutor}&select=id&limit=1`);
    if (own.length === 0) return fail("That group no longer exists.");
    owner = { tutorId: tutor, owner: { groupId }, fromFamily: false };
  } else {
    if (typeof studentId !== "string" || !isUuid(studentId)) return fail("That student no longer exists.");
    const own = await rest<{ id: string }>(env, `students?id=eq.${studentId}&tutor_id=eq.${tutor}&select=id&limit=1`);
    if (own.length === 0) return fail("That student no longer exists.");
    owner = { tutorId: tutor, owner: studentId, fromFamily: false };
  }
  return finish ? finishUpload(env, owner, input) : startUpload(env, owner, input);
}

/** After a tutor deletes materials or a student: remove the files themselves. */
async function tutorDeleteFiles(env: Env, request: Request): Promise<Response> {
  const tutor = await tutorId(request, env);
  if (!tutor) return fail("You are signed out. Sign in and try again.", 401);
  const { keys } = await readJson(request);
  if (!Array.isArray(keys) || keys.length > 50) return fail("Nothing to delete.");
  const own = keys.filter((key): key is string => typeof key === "string" && keyBelongsTo(key, tutor));
  if (own.length === 0) return ok(null);

  // Never remove a file that a row still points to: the row is deleted first, by the tutor.
  const list = own.map((key) => `"${key}"`).join(",");
  const used = await rest<{ storage_key: string }>(
    env,
    `materials?tutor_id=eq.${tutor}&storage_key=in.(${encodeURIComponent(list)})&select=storage_key`,
  );
  const inUse = new Set(used.map((row) => row.storage_key));
  await deleteObjects(env, own.filter((key) => !inUse.has(key)));
  return ok(null);
}

/* ---------------------------------------------------------------------------------------------- */
/* The tutor directory: requests from visitors, and a tutor's public photo                        */
/* ---------------------------------------------------------------------------------------------- */

/** The only fields a request carries into the database. tests/unit.test.ts holds it to these. */
export const ENQUIRY_FIELDS = [
  "p_slug",
  "p_course",
  "p_name",
  "p_email",
  "p_phone",
  "p_for",
  "p_student",
  "p_message",
  "p_sender",
  "p_account",
  "p_account_kind",
] as const;

/**
 * Who a request came from, for the limits and for "Spam": a keyed hash of the network address,
 * so the address itself is never stored. Keyed with the secret this Worker already holds.
 */
export async function senderKey(env: Env, request: Request): Promise<string> {
  const address = request.headers.get("cf-connecting-ip") ?? "local";
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(env.SUPABASE_SERVICE_ROLE_KEY),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const mac = await crypto.subtle.sign("HMAC", key, encoder.encode(`enquiry-sender:${senderBucket(address)}`));
  return [...new Uint8Array(mac).slice(0, 16)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

/**
 * A visitor's request to a tutor. Nobody is signed in and there is no CAPTCHA, so this is where
 * spam is kept down: the request must come from this site's own page, be small and plain, and
 * pass checkEnquiry (which also spots a form filled in by a program). The limits per sender and
 * per tutor, and senders a tutor marked as spam, are handled in the database by record_enquiry,
 * in the same single call that stores the request.
 *
 * Sent while signed in to a parent's or student's account, the request carries the account: its
 * name and email come from the account, not the form, and a parent writes for their child. When
 * the tutor adds it as a student, that student's page goes on the account (see the migration
 * 20261209000400_account_requests.sql).
 */
async function sendEnquiry(env: Env, request: Request, slug: string): Promise<Response> {
  // Stricter than the tutor endpoints: a browser always names the page a form was sent from.
  if (request.headers.get("origin") !== new URL(request.url).origin) return notFound();
  if (!isSlug(slug)) return notFound();
  if (Number(request.headers.get("content-length") ?? 0) > 8192) return fail("That message is too long.");
  const body = await request.text();
  if (body.length > 8192) return fail("That message is too long.");
  let input: unknown;
  try {
    input = JSON.parse(body);
  } catch {
    return fail("That request could not be read. Reload the page and try again.");
  }
  if (!input || typeof input !== "object") return fail("That request could not be read. Reload the page and try again.");

  // Only a request that brings a session costs the extra reads.
  const user = accessToken(request) ? await signedIn(request, env) : null;
  const kind = user ? await accountKindOf(env, user.id) : null;
  const member = user && (kind === "parent" || kind === "student") ? { ...user, kind } : null;
  const form = input as Record<string, unknown>;
  const checked = checkEnquiry(
    member
      ? {
          ...form,
          name: member.name,
          email: member.email,
          forWhom: member.kind === "parent" ? "child" : "me",
          // An account's request may go in one tap: the time it took proves nothing here.
          took: ENQUIRY_MIN_MS,
        }
      : form,
  );
  if (!checked.ok) return fail(checked.error);
  // A program filled the form in: it hears "sent" like anyone else, and nothing is stored.
  if (checked.bot) return ok(null);

  const { values } = checked;
  const row: Record<(typeof ENQUIRY_FIELDS)[number], string | null> = {
    p_slug: slug,
    p_course: values.courseId,
    p_name: values.name,
    p_email: values.email,
    p_phone: values.phone,
    p_for: values.forWhom,
    p_student: values.studentName,
    p_message: values.message,
    p_sender: await senderKey(env, request),
    p_account: member?.id ?? null,
    p_account_kind: member?.kind ?? null,
  };
  const response = await fetch(`${env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/rpc/record_enquiry`, {
    method: "POST",
    headers: { ...keyHeaders(env), "Content-Type": "application/json" },
    body: JSON.stringify(row),
  });
  if (!response.ok) throw new Error(`Database write failed (${response.status})`);
  const outcome: unknown = await response.json();
  if (outcome === "sent") return ok(null);
  if (outcome === "limited") return fail("You have sent several requests in a short time. Try again tomorrow.");
  if (outcome === "busy") return fail("This tutor has had a lot of requests today. Try again tomorrow.");
  return fail("This tutor is not taking requests at the moment.");
}

/** The signed-in tutor's profile row, or undefined when they have not started one. */
async function ownProfile(env: Env, tutor: string): Promise<{ photo_key: string | null } | undefined> {
  const rows = await rest<{ photo_key: string | null }>(
    env,
    `tutor_profiles?tutor_id=eq.${tutor}&select=photo_key&limit=1`,
  );
  return rows[0];
}

async function setPhoto(env: Env, tutor: string, key: string | null): Promise<boolean> {
  const response = await fetch(`${env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/tutor_profiles?tutor_id=eq.${tutor}`, {
    method: "PATCH",
    headers: { ...keyHeaders(env), "Content-Type": "application/json", Prefer: "return=minimal" },
    body: JSON.stringify({ photo_key: key }),
  });
  // 409: that file is already another profile's photo.
  if (response.status === 409) return false;
  if (!response.ok) throw new Error(`Database write failed (${response.status})`);
  return true;
}

/**
 * A tutor's public photo, in three small steps like any upload: a signed URL to send the picture
 * to, then "finish" puts it on the profile and removes the one it replaces; "remove" takes it off.
 * The profile's photo is written only here, after the stored file has been looked at.
 */
async function tutorPhoto(env: Env, request: Request, step: "start" | "finish" | "remove"): Promise<Response> {
  const tutor = await tutorId(request, env);
  if (!tutor) return fail("You are signed out. Sign in and try again.", 401);
  const profile = await ownProfile(env, tutor);
  if (!profile) return fail("Save your profile first.");

  if (step === "start") {
    const { size } = await readJson(request);
    if (typeof size !== "number" || !Number.isInteger(size) || size <= 0) return fail("That picture is empty.");
    if (size > MAX_PHOTO_BYTES) return fail("That picture is too large. Choose another.");
    const key = `${crypto.randomUUID()}.jpg`;
    return ok({ url: await signUpload(env, key, PHOTO_BUCKET), key, contentType: "image/jpeg" });
  }

  if (step === "finish") {
    const { key } = await readJson(request);
    if (!isPhotoKey(key)) return fail("That picture didn't upload. Try again.");
    // Trust what storage says about the file, not what the browser claims.
    const stored = await objectInfo(env, key, PHOTO_BUCKET);
    if (!stored) return fail("That picture didn't upload. Try again.");
    if (stored.size > MAX_PHOTO_BYTES || !stored.contentType.startsWith("image/jpeg")) {
      await deleteObjects(env, [key], PHOTO_BUCKET);
      return fail("That picture can't be used. Choose another.");
    }
    if (!(await setPhoto(env, tutor, key))) return fail("That picture can't be used. Choose another.");
  } else {
    await setPhoto(env, tutor, null);
  }
  if (profile.photo_key && isPhotoKey(profile.photo_key)) await deleteObjects(env, [profile.photo_key], PHOTO_BUCKET);
  return ok(null);
}

/* ---------------------------------------------------------------------------------------------- */
/* Calendar feeds                                                                                 */
/* ---------------------------------------------------------------------------------------------- */

type FeedLesson = {
  id: string;
  student_id: string;
  starts_at: string;
  minutes: number;
  status: string;
  topic: string | null;
  meeting_url: string | null;
  updated_at: string;
  group_id: string | null;
  group_session_id: string | null;
};
type FeedStudent = { id: string; tutor_id: string; name: string; meeting_url: string | null };
const FEED_LESSON = "id,student_id,starts_at,minutes,status,topic,meeting_url,updated_at,group_id,group_session_id";

/**
 * The tutor's feed shows a group lesson once, not once per student. It is cancelled only when it
 * is cancelled for everyone.
 */
export function oncePerGroupLesson(lessons: FeedLesson[]): FeedLesson[] {
  const out: FeedLesson[] = [];
  const bySession = new Map<string, FeedLesson>();
  for (const lesson of lessons) {
    if (!lesson.group_session_id) {
      out.push(lesson);
      continue;
    }
    const first = bySession.get(lesson.group_session_id);
    if (!first) {
      const copy = { ...lesson };
      bySession.set(lesson.group_session_id, copy);
      out.push(copy);
      continue;
    }
    if (lesson.status !== "cancelled") first.status = first.status === "cancelled" ? lesson.status : first.status;
    if (lesson.updated_at > first.updated_at) first.updated_at = lesson.updated_at;
  }
  return out;
}

/**
 * A subscribable calendar. The secret is one of three: a tutor's calendar token (all their
 * lessons), a parent's link token (the lessons of all their children) or a student's link token
 * (their own lessons).
 */
async function calendar(env: Env, rawToken: string): Promise<Response> {
  const token = rawToken.replace(/\.ics$/i, "");
  if (!isToken(token)) return notFound();
  const since = encodeURIComponent(new Date(Date.now() - 60 * 86_400_000).toISOString());
  const feed = (title: string, events: IcsEvent[]) =>
    new Response(buildCalendar(title, events), {
      headers: { "Content-Type": "text/calendar; charset=utf-8", "Cache-Control": "private, max-age=300" },
    });

  const tutors = await rest<{ user_id: string; meeting_url: string | null }>(
    env,
    `tutors?calendar_token=eq.${token}&select=user_id,meeting_url&limit=1`,
  );
  const tutor = tutors[0];
  if (tutor) {
    const [lessons, students, groups] = await Promise.all([
      rest<FeedLesson>(env, `lessons?tutor_id=eq.${tutor.user_id}&starts_at=gte.${since}&select=${FEED_LESSON}&order=starts_at&limit=1000`),
      rest<FeedStudent>(env, `students?tutor_id=eq.${tutor.user_id}&select=id,tutor_id,name,meeting_url`),
      rest<{ id: string; name: string }>(env, `groups?tutor_id=eq.${tutor.user_id}&select=id,name`),
    ]);
    const byId = new Map(students.map((s) => [s.id, s]));
    const groupName = new Map(groups.map((g) => [g.id, g.name]));
    return feed(
      "Lessons",
      oncePerGroupLesson(lessons).map((lesson) => {
        const topic = lesson.topic ? `: ${lesson.topic}` : "";
        if (lesson.group_session_id) {
          return {
            uid: lesson.group_session_id,
            start: new Date(lesson.starts_at),
            minutes: lesson.minutes,
            title: `${(lesson.group_id && groupName.get(lesson.group_id)) || "Group lesson"} (group)${topic}`,
            url: lesson.meeting_url ?? tutor.meeting_url,
            cancelled: lesson.status === "cancelled",
            updatedAt: new Date(lesson.updated_at),
          };
        }
        const student = byId.get(lesson.student_id);
        return {
          uid: lesson.id,
          start: new Date(lesson.starts_at),
          minutes: lesson.minutes,
          title: `${student?.name ?? "Lesson"}${topic}`,
          url: lesson.meeting_url ?? student?.meeting_url ?? tutor.meeting_url,
          cancelled: lesson.status === "cancelled",
          updatedAt: new Date(lesson.updated_at),
        };
      }),
    );
  }

  // A parent's link covers every child of theirs; a student's link covers that student.
  const parents = await rest<{ id: string }>(env, `parents?portal_token=eq.${token}&select=id&limit=1`);
  const students = await rest<FeedStudent>(
    env,
    parents[0]
      ? `students?parent_id=eq.${parents[0].id}&archived_at=is.null&select=id,tutor_id,name,meeting_url&order=name`
      : `students?student_token=eq.${token}&archived_at=is.null&select=id,tutor_id,name,meeting_url`,
  );
  if (students.length === 0) return notFound();
  const owners = await rest<{ name: string; meeting_url: string | null }>(
    env,
    `tutors?user_id=eq.${students[0].tutor_id}&select=name,meeting_url&limit=1`,
  );
  const owner = owners[0];
  if (!owner) return notFound();

  const byId = new Map(students.map((s) => [s.id, s]));
  const lessons = await rest<FeedLesson>(
    env,
    `lessons?student_id=in.(${students.map((s) => s.id).join(",")})&starts_at=gte.${since}&select=${FEED_LESSON}&order=starts_at&limit=1000`,
  );
  const title = students.length === 1 ? `${students[0].name}'s lessons` : `Lessons with ${owner.name}`;
  return feed(
    title,
    lessons.map((lesson) => {
      const student = byId.get(lesson.student_id)!;
      return {
        uid: lesson.id,
        start: new Date(lesson.starts_at),
        minutes: lesson.minutes,
        title: `${student.name}'s ${lesson.group_session_id ? "group lesson" : "lesson"} with ${owner.name}`,
        description: lesson.topic ?? undefined,
        // A group lesson's link is the group's, never the student's own one-to-one link.
        url: lesson.meeting_url ?? (lesson.group_session_id ? null : student.meeting_url) ?? owner.meeting_url,
        cancelled: lesson.status === "cancelled",
        updatedAt: new Date(lesson.updated_at),
      };
    }),
  );
}

/* ---------------------------------------------------------------------------------------------- */
/* Routing                                                                                        */
/* ---------------------------------------------------------------------------------------------- */

export async function handle(request: Request, env: Env): Promise<Response> {
  const path = new URL(request.url).pathname.split("/").filter(Boolean);
  const [a, b, c, d, e] = path;
  const get = request.method === "GET" || request.method === "HEAD";
  const post = request.method === "POST" && sameOrigin(request);

  if (get) {
    if (a === "cal" && path.length === 2) return calendar(env, b);
    if (a === "files" && path.length === 2) return tutorFile(env, request, b);
    if (a === "s" && c === "files" && path.length === 4) return studentFile(env, request, b, d);
    if (a === "api" && b === "s" && path.length === 3) return studentPage(env, request, c);
    if (a === "api" && b === "p" && path.length === 3) return parentPage(env, request, c);
    if (a === "api" && b === "home" && path.length === 2) return accountHome(env, request);
    if (a === "api" && b === "family" && path.length === 3) return familyInvite(env, request, c);
    // A student's page in the workspace used to be /students/<id>.
    if (a === "students" && path.length === 2 && isUuid(b)) return redirect(`/student?id=${b}`);
  }
  // A visitor's request has its own, stricter check of where it came from.
  if (request.method === "POST" && a === "api" && b === "t" && d === "enquiries" && path.length === 4)
    return sendEnquiry(env, request, c);
  if (post && a === "api") {
    if (b === "profile-photo" && path.length === 2) return tutorPhoto(env, request, "start");
    if (b === "profile-photo" && c === "finish" && path.length === 3) return tutorPhoto(env, request, "finish");
    if (b === "profile-photo" && c === "remove" && path.length === 3) return tutorPhoto(env, request, "remove");
    if (b === "uploads" && path.length === 2) return tutorUpload(env, request, false);
    if (b === "uploads" && c === "finish" && path.length === 3) return tutorUpload(env, request, true);
    if (b === "files" && c === "delete" && path.length === 3) return tutorDeleteFiles(env, request);
    if (b === "p" && d === "claim" && path.length === 4) return claimParentPage(env, request, c);
    if (b === "s" && d === "claim" && path.length === 4) return claimStudentPage(env, request, c);
    if (b === "family" && c === "invite" && path.length === 3) return inviteParent(env, request);
    if (b === "family" && c === "remove" && path.length === 3) return removeFamily(env, request);
    if (b === "family" && d === "accept" && path.length === 4) return acceptFamily(env, request, c);
    if (b === "s" && d === "uploads" && path.length === 4) return studentUpload(env, request, c, false);
    if (b === "s" && d === "uploads" && e === "finish" && path.length === 5) return studentUpload(env, request, c, true);
  }
  if (a === "api") return notFound();
  // Anything else is not ours: the asset layer answers with the "not here" page.
  return env.ASSETS.fetch(request);
}

const worker = {
  async fetch(request: Request, env: Env): Promise<Response> {
    try {
      return await handle(request, env);
    } catch (error) {
      console.error(error);
      return new Response("Something went wrong", { status: 500, headers: PRIVATE });
    }
  },
};

export default worker;
