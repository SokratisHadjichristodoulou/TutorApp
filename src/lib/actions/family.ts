import { refresh } from "@/lib/live";
import { accessToken } from "@/lib/session";
import { isToken, isUuid } from "@/lib/tokens";
import { fail, type ActionResult } from "./result";

/**
 * A student's parents. The student invites a parent by email; the parent accepts with a parent's
 * account that has that address; either of them can end it. All of it goes through this site's
 * Worker, which checks the session: nobody reads or writes these links straight from the browser.
 */

async function call<T>(path: string, init: RequestInit = {}): Promise<ActionResult<T>> {
  const session = await accessToken();
  if (!session) return fail("Sign in first.");
  const response = await fetch(path, {
    ...init,
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${session}`, ...init.headers },
  });
  if (response.status === 404) return fail("This invite is no longer active. Ask for a new one.");
  const result = (await response.json().catch(() => null)) as (ActionResult<T> & { kind?: string }) | null;
  if (!result || typeof result.ok !== "boolean") return fail(`That didn't work (${response.status}). Try again.`);
  return result;
}

/** The student invites a parent. Returns the invite's secret, for the student to send. */
export async function inviteParent(email: string): Promise<ActionResult<{ token: string }>> {
  const result = await call<{ token: string }>("/api/family/invite", { method: "POST", body: JSON.stringify({ email }) });
  if (result.ok) refresh();
  return result;
}

/** Who sent this invite, for the parent's accept screen. "wrong-kind" when not signed in as a parent. */
export async function readFamilyInvite(
  token: string,
): Promise<{ studentName: string; accepted: boolean } | { problem: "missing" | "signed-out" | "wrong-kind" | string }> {
  if (!isToken(token)) return { problem: "missing" };
  const session = await accessToken();
  if (!session) return { problem: "signed-out" };
  const response = await fetch(`/api/family/${token}`, { headers: { Authorization: `Bearer ${session}` } });
  if (response.status === 404) return { problem: "missing" };
  if (response.status === 401) return { problem: "signed-out" };
  const result = (await response.json().catch(() => null)) as
    | { ok: true; data: { studentName: string; accepted: boolean } }
    | { ok: false; error: string }
    | null;
  if (!result) throw new Error(`Could not read the invite (${response.status})`);
  return result.ok ? result.data : { problem: result.error };
}

/** The parent accepts the invite. */
export async function acceptFamily(token: string): Promise<ActionResult<null>> {
  if (!isToken(token)) return fail("This invite is no longer active. Ask for a new one.");
  return call<null>(`/api/family/${token}/accept`, { method: "POST", body: "{}" });
}

/** The student removes a parent, or the parent a child. */
export async function removeFamily(id: string): Promise<ActionResult<null>> {
  if (!isUuid(id)) return fail("That link no longer exists.");
  const result = await call<null>("/api/family/remove", { method: "POST", body: JSON.stringify({ id }) });
  if (result.ok) refresh();
  return result;
}
