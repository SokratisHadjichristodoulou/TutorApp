import { refresh } from "@/lib/live";
import { accessToken } from "@/lib/session";
import { createClient } from "@/lib/supabase/browser";
import { isToken, isUuid } from "@/lib/tokens";
import { done, fail, type ActionResult } from "./result";

/**
 * A parent's account gathers their tutors' parent pages. Adding one goes through this site's
 * Worker, which checks the link is real and the account is a parent's; removing one is the
 * parent's own row, which they may delete themselves.
 */

/** "Add to my account" on /p/<link>. */
export async function claimParentPage(token: string): Promise<ActionResult> {
  if (!isToken(token)) return fail("This link is no longer active.");
  const session = await accessToken();
  if (!session) return fail("Sign in to your parent account first.");
  const response = await fetch(`/api/p/${token}/claim`, {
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
