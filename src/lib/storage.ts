import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Files live in a private Supabase Storage bucket. Browsers never get storage rights of their
 * own: the server checks who is asking, then hands out a short-lived signed URL.
 */
export const MAX_FILE_BYTES = 25 * 1024 * 1024;
const BUCKET = "materials";

const bucket = () => createAdminClient().storage.from(BUCKET);

export function cleanFileName(name: string): string {
  const trimmed = name.normalize("NFC").replace(/[\u0000-\u001f\u007f/\\]/g, "").trim();
  return (trimmed || "file").slice(-180);
}

export function newStorageKey(tutorId: string, studentId: string, fileName: string): string {
  // Storage keys must be plain ASCII; the real name is kept in the database.
  const safe = cleanFileName(fileName)
    .normalize("NFKD")
    .replace(/[^\w.\-]+/g, "_")
    .replace(/_+/g, "_")
    .slice(-80);
  return `t/${tutorId}/s/${studentId}/${crypto.randomUUID()}/${safe || "file"}`;
}

export function keyBelongsTo(key: string, tutorId: string, studentId: string): boolean {
  return key.startsWith(`t/${tutorId}/s/${studentId}/`) && !key.includes("..");
}

/** A URL the browser can PUT one file to. The bucket itself enforces the 25 MB limit. */
export async function signUpload(key: string): Promise<string> {
  const { data, error } = await bucket().createSignedUploadUrl(key);
  if (error || !data) throw new Error(error?.message ?? "Could not prepare the upload");
  return data.signedUrl;
}

export async function signDownload(key: string, fileName: string, inline = false): Promise<string> {
  const { data, error } = await bucket().createSignedUrl(key, 120, {
    download: inline ? false : fileName,
  });
  if (error || !data) throw new Error(error?.message ?? "Could not open the file");
  return data.signedUrl;
}

/** Size and stored content type of an uploaded object, or null when it is not there. */
export async function objectInfo(key: string): Promise<{ size: number; contentType: string } | null> {
  const { data, error } = await bucket().info(key);
  if (error || !data) return null;
  const info = data as { size?: number; contentType?: string; metadata?: { size?: number; mimetype?: string } };
  const size = info.size ?? info.metadata?.size;
  if (typeof size !== "number") return null;
  return {
    size,
    contentType: (info.contentType ?? info.metadata?.mimetype ?? "application/octet-stream").slice(0, 200),
  };
}

export async function deleteObjects(keys: string[]): Promise<void> {
  if (keys.length === 0) return;
  for (let i = 0; i < keys.length; i += 100) {
    await bucket().remove(keys.slice(i, i + 100));
  }
}

export function formatBytes(bytes: number | null | undefined): string {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
