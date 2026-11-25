import type { ActionResult } from "@/lib/actions/result";
import { accessToken } from "@/lib/session";

/**
 * Files live in a private Supabase Storage bucket. Browsers never get storage rights of their
 * own: this site's Worker (src/worker) checks who is asking, then hands out a short-lived signed
 * URL. These are the calls to it.
 */
export const MAX_FILE_BYTES = 25 * 1024 * 1024;

async function post<T>(path: string, body: unknown, signedIn: boolean): Promise<ActionResult<T>> {
  const token = signedIn ? await accessToken() : null;
  const response = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify(body),
  });
  const result = (await response.json().catch(() => null)) as ActionResult<T> | null;
  if (!result || typeof result.ok !== "boolean") throw new Error(`Request failed (${response.status})`);
  return result;
}

export type UploadTicket = { url: string; key: string; contentType: string };
type UploadFile = { fileName: string; size: number; contentType: string };
/** Who a tutor's file is for: one student, or every student in a group. */
export type MaterialOwner = { studentId: string } | { groupId: string };

/** A tutor's upload, step 1: a short-lived URL the browser can send the file to. */
export const startTutorUpload = (input: UploadFile & MaterialOwner) =>
  post<UploadTicket>("/api/uploads", input, true);

/** Step 2: the file is in storage, record it against the student or the group, in a lesson if `setId`. */
export const finishTutorUpload = (input: MaterialOwner & { key: string; fileName: string; setId?: string }) =>
  post<null>("/api/uploads/finish", input, true);

/** A student's upload. No account: the secret in their link is the permission. */
export const startLinkUpload = (token: string, input: UploadFile) =>
  post<UploadTicket>(`/api/s/${token}/uploads`, input, false);

export const finishLinkUpload = (token: string, input: { key: string; fileName: string }) =>
  post<null>(`/api/s/${token}/uploads/finish`, input, false);

/**
 * The tutor's public photo. The same three steps as any upload, into a public bucket: the Worker
 * signs the upload, then puts the stored picture on the profile (and removes the one before).
 */
export const startPhotoUpload = (size: number) => post<UploadTicket>("/api/profile-photo", { size }, true);
export const finishPhotoUpload = (key: string) => post<null>("/api/profile-photo/finish", { key }, true);
export const removePhoto = () => post<null>("/api/profile-photo/remove", {}, true);

/** Removes files whose rows the tutor has just deleted. A failure only leaves an unused file behind. */
export async function deleteObjects(keys: string[]): Promise<void> {
  for (let i = 0; i < keys.length; i += 50) {
    await post<null>("/api/files/delete", { keys: keys.slice(i, i + 50) }, true);
  }
}

export function formatBytes(bytes: number | null | undefined): string {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
