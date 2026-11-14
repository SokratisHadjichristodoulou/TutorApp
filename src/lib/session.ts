import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { auth } from "@/lib/auth/server";
import { db } from "@/lib/db";
import { tutors, type Tutor } from "@/lib/db/schema";
import { newToken } from "@/lib/tokens";

export const getUser = cache(async () => {
  // Reading cookies first marks this as request-time work, so a build-time prerender stops here
  // (behind its Suspense boundary) instead of calling the auth service with no request.
  await cookies();
  const { data: session } = await auth.getSession();
  return session?.user ?? null;
});

/** The signed-in tutor's profile, created on first use. Redirects to sign-in when signed out. */
export const requireTutor = cache(async (): Promise<Tutor> => {
  const user = await getUser();
  if (!user) redirect("/auth/sign-in");

  const existing = await db.query.tutors.findFirst({ where: eq(tutors.userId, user.id) });
  if (existing) return existing;

  const [created] = await db
    .insert(tutors)
    .values({
      userId: user.id,
      name: user.name?.trim() || user.email.split("@")[0],
      email: user.email,
      calendarToken: newToken(),
    })
    .onConflictDoNothing()
    .returning();
  if (created) return created;

  const raced = await db.query.tutors.findFirst({ where: eq(tutors.userId, user.id) });
  if (!raced) throw new Error("Could not create the tutor profile");
  return raced;
});

/** Same as requireTutor, but sends a brand-new tutor through first-run setup. */
export async function requireReadyTutor(): Promise<Tutor> {
  const tutor = await requireTutor();
  if (!tutor.onboardedAt) redirect("/welcome");
  return tutor;
}
