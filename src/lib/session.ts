import { readKind, type AccountKind } from "@/lib/accounts";
import { toTutor, type Tutor } from "@/lib/db/schema";
import { isSupabaseConfigured } from "@/lib/env";
import { onRefresh, redirect } from "@/lib/live";
import { createClient } from "@/lib/supabase/browser";
import { newToken } from "@/lib/tokens";

/**
 * The signed-in user of this browser, from the session Supabase keeps here (renewed when it is
 * about to expire). This is not what protects the data: every read and write is checked again
 * by row level security with the same session.
 */
export async function getUser() {
  if (!isSupabaseConfigured()) return null;
  const { data } = await createClient().auth.getSession();
  return data.session?.user ?? null;
}

/** The access token to send to this site's own endpoints (files), or null when signed out. */
export async function accessToken(): Promise<string | null> {
  if (!isSupabaseConfigured()) return null;
  const { data } = await createClient().auth.getSession();
  return data.session?.access_token ?? null;
}

type User = NonNullable<Awaited<ReturnType<typeof getUser>>>;

/**
 * The kind of account: tutor, parent or student, as chosen at sign-up. The database keeps it
 * (accounts); what the user's own details say counts only if that row is missing.
 */
async function kindOf(user: User): Promise<AccountKind> {
  const { data } = await createClient().from("accounts").select("kind").eq("user_id", user.id).maybeSingle();
  return readKind(data?.kind ?? user.user_metadata?.kind);
}

/** Not a tutor: a parent's or a student's account, which has no tutor profile. */
const NOT_A_TUTOR = "not a tutor" as const;

/** The tutor's profile, or null when nobody is signed in. */
async function loadTutor(): Promise<Tutor | null | typeof NOT_A_TUTOR> {
  const user = await getUser();
  if (!user) return null;
  // A parent or student never gets a tutor profile (the database refuses one too).
  if ((await kindOf(user)) !== "tutor") return NOT_A_TUTOR;

  const supabase = createClient();
  const { data: existing } = await supabase.from("tutors").select("*").eq("user_id", user.id).maybeSingle();
  if (existing) return toTutor(existing);

  const metaName = typeof user.user_metadata?.name === "string" ? user.user_metadata.name.trim() : "";
  const { data: created, error } = await supabase
    .from("tutors")
    .insert({
      user_id: user.id,
      name: (metaName || user.email?.split("@")[0] || "Tutor").slice(0, 80),
      email: user.email ?? "",
      calendar_token: newToken(),
    })
    .select("*")
    .single();
  if (created) return toTutor(created);

  // Two tabs can race to create the row on the very first visit.
  const { data: raced } = await supabase.from("tutors").select("*").eq("user_id", user.id).maybeSingle();
  if (!raced) throw new Error(error?.message ?? "Could not create the tutor profile");
  return toTutor(raced);
}

// One read serves everything a page loads at once; any change (refresh) reads it again.
let current: Promise<Tutor | null | typeof NOT_A_TUTOR> | null = null;
onRefresh(() => {
  current = null;
});

/**
 * The signed-in tutor's profile, created on first use. Goes to sign-in when signed out, and a
 * parent or student to their own home: tutor pages are for tutors.
 */
export async function requireTutor(): Promise<Tutor> {
  const mine = (current ??= loadTutor());
  const tutor = await mine.catch((error: unknown) => {
    if (current === mine) current = null;
    throw error;
  });
  if (tutor === NOT_A_TUTOR) return redirect("/home");
  if (tutor) return tutor;
  if (current === mine) current = null;
  return redirect("/auth/sign-in");
}

/** The signed-in user's kind of account, or null when nobody is signed in. */
export async function accountKind(): Promise<AccountKind | null> {
  const user = await getUser();
  return user ? kindOf(user) : null;
}

export type Member = { name: string; email: string; kind: "parent" | "student" };

/**
 * The signed-in parent or student, for their home. Goes to sign-in when signed out, and a tutor
 * to Today.
 */
export async function requireMember(): Promise<Member> {
  const user = await getUser();
  if (!user) return redirect("/auth/sign-in");
  const kind = await kindOf(user);
  if (kind === "tutor") return redirect("/today");
  return toMember(user, kind);
}

/** The signed-in parent or student, or null for anyone else. Never leaves the page. */
export async function currentMember(): Promise<Member | null> {
  const user = await getUser();
  if (!user) return null;
  const kind = await kindOf(user);
  return kind === "tutor" ? null : toMember(user, kind);
}

function toMember(user: { email?: string; user_metadata?: Record<string, unknown> }, kind: Member["kind"]): Member {
  const metaName = typeof user.user_metadata?.name === "string" ? user.user_metadata.name.trim() : "";
  return { name: metaName || user.email?.split("@")[0] || "You", email: user.email ?? "", kind };
}

/** Same as requireTutor, but sends a brand-new tutor through first-run setup. */
export async function requireReadyTutor(): Promise<Tutor> {
  const tutor = await requireTutor();
  if (!tutor.onboardedAt) return redirect("/welcome");
  return tutor;
}

/** Forgets the cached profile, for sign-in and sign-out. */
export function forgetTutor(): void {
  current = null;
}
