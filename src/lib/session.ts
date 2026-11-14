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

/** The tutor's profile, or null when nobody is signed in. */
async function loadTutor(): Promise<Tutor | null> {
  const user = await getUser();
  if (!user) return null;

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
let current: Promise<Tutor | null> | null = null;
onRefresh(() => {
  current = null;
});

/** The signed-in tutor's profile, created on first use. Goes to sign-in when signed out. */
export async function requireTutor(): Promise<Tutor> {
  const mine = (current ??= loadTutor());
  const tutor = await mine.catch((error: unknown) => {
    if (current === mine) current = null;
    throw error;
  });
  if (tutor) return tutor;
  if (current === mine) current = null;
  return redirect("/auth/sign-in");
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
