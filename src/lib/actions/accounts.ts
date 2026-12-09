import { refresh } from "@/lib/live";
import { accessToken } from "@/lib/session";
import { createClient } from "@/lib/supabase/browser";
import { isToken, isUuid } from "@/lib/tokens";
import { done, fail, type ActionResult } from "./result";

/**
 * A parent's account gathers their tutors' parent pages, and a student's their student pages.
 * Adding one goes through this site's Worker, which checks the link is real and the account is the
 * right kind; removing one is the account's own row, which it may delete itself.
 */

/** "Add to my account" on /p/<link>. */
export function claimParentPage(token: string): Promise<ActionResult> {
  return claim("p", token, "Sign in to your parent account first.");
}

/** "Add to my account" on /s/<link>. */
export function claimStudentPage(token: string): Promise<ActionResult> {
  return claim("s", token, "Sign in to your student account first.");
}

async function claim(page: "p" | "s", token: string, signedOut: string): Promise<ActionResult> {
  if (!isToken(token)) return fail("This link is no longer active.");
  const session = await accessToken();
  if (!session) return fail(signedOut);
  const response = await fetch(`/api/${page}/${token}/claim`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${session}` },
    body: "{}",
  });
  const result = (await response.json().catch(() => null)) as ActionResult | null;
  if (!result || typeof result.ok !== "boolean") return fail(`That didn't work (${response.status}). Try again.`);
  if (result.ok) refresh();
  return result;
}

/** Takes a tutor's page off the account. The page itself, and its link, are not touched. */
export async function removeParentPage(parentId: string): Promise<ActionResult> {
  if (!isUuid(parentId)) return fail("That page is no longer on your account.");
  const supabase = createClient();
  const { error } = await supabase.from("parent_links").delete().eq("parent_id", parentId);
  if (error) return fail("That didn't work. Try again.");
  refresh();
  return done();
}

/**
 * Whether this parent page is on the signed-in account, added with this same link. Added with an
 * older link (the tutor has since sent a new one), it no longer counts: it is added again.
 */
export async function hasParentPage(parentId: string, token: string): Promise<boolean> {
  if (!isUuid(parentId) || !isToken(token)) return false;
  const { data } = await createClient().from("parent_links").select("token").eq("parent_id", parentId).limit(1);
  return (data ?? []).some((row) => row.token === token);
}

/** Takes a tutor's student page off a student's account. The page and its link are not touched. */
export async function removeStudentPage(studentId: string): Promise<ActionResult> {
  if (!isUuid(studentId)) return fail("That page is no longer on your account.");
  const { error } = await createClient().from("student_links").delete().eq("student_id", studentId);
  if (error) return fail("That didn't work. Try again.");
  refresh();
  return done();
}

/**
 * Whether this student page is on the signed-in account, added with this same link. The account's
 * own few rows are read and compared here, so the link never travels in a query.
 */
export async function hasStudentPage(token: string): Promise<boolean> {
  if (!isToken(token)) return false;
  const { data } = await createClient().from("student_links").select("token").limit(10);
  return (data ?? []).some((row) => row.token === token);
}
