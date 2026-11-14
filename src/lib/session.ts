import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { toTutor, type Tutor } from "@/lib/db/schema";
import { isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { newToken } from "@/lib/tokens";

export const getUser = cache(async () => {
  if (!isSupabaseConfigured()) return null;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
});

/** The signed-in tutor's profile, created on first use. Redirects to sign-in when signed out. */
export const requireTutor = cache(async (): Promise<Tutor> => {
  const user = await getUser();
  if (!user) redirect("/auth/sign-in");

  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("tutors")
    .select("*")
    .eq("user_id", user.id)
    .maybeSingle();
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

  // Two requests can race to create the row on the very first visit.
  const { data: raced } = await supabase
    .from("tutors")
    .select("*")
    .eq("user_id", user.id)
    .maybeSingle();
  if (!raced) throw new Error(error?.message ?? "Could not create the tutor profile");
  return toTutor(raced);
});

/** Same as requireTutor, but sends a brand-new tutor through first-run setup. */
export async function requireReadyTutor(): Promise<Tutor> {
  const tutor = await requireTutor();
  if (!tutor.onboardedAt) redirect("/welcome");
  return tutor;
}
