import "server-only";
import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { randomUUID } from "node:crypto";

/** Files live in a private bucket. Browsers only ever get short-lived signed URLs. */
export const MAX_FILE_BYTES = 25 * 1024 * 1024;
const BUCKET = process.env.STORAGE_BUCKET ?? "materials";

const globalForS3 = globalThis as unknown as { s3?: S3Client };

export const s3 =
  globalForS3.s3 ??
  new S3Client({
    region: process.env.AWS_REGION,
    endpoint: process.env.AWS_ENDPOINT_URL_S3,
    forcePathStyle: true,
    // Signed browser uploads must not carry SDK checksum headers the browser will not send.
    requestChecksumCalculation: "WHEN_REQUIRED",
    responseChecksumValidation: "WHEN_REQUIRED",
    credentials: {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
    },
  });

if (process.env.NODE_ENV !== "production") globalForS3.s3 = s3;

export function cleanFileName(name: string): string {
  const trimmed = name.normalize("NFC").replace(/[\u0000-\u001f\u007f/\\]/g, "").trim();
  return (trimmed || "file").slice(-180);
}

export function newStorageKey(tutorId: string, studentId: string, fileName: string): string {
  const safe = cleanFileName(fileName).replace(/[^\w.\-]+/g, "_");
  return `t/${tutorId}/s/${studentId}/${randomUUID()}/${safe}`;
}

export function keyBelongsTo(key: string, tutorId: string, studentId: string): boolean {
  return key.startsWith(`t/${tutorId}/s/${studentId}/`);
}

/** A URL the browser can PUT exactly `size` bytes of `contentType` to, for five minutes. */
export async function signUpload(key: string, contentType: string, size: number): Promise<string> {
  return getSignedUrl(
    s3,
    new PutObjectCommand({
      Bucket: BUCKET,
      Key: key,
      ContentType: contentType,
      ContentLength: size,
    }),
    { expiresIn: 300 },
  );
}

export async function signDownload(key: string, fileName: string, inline = false): Promise<string> {
  const disposition = `${inline ? "inline" : "attachment"}; filename*=UTF-8''${encodeURIComponent(fileName)}`;
  return getSignedUrl(
    s3,
    new GetObjectCommand({
      Bucket: BUCKET,
      Key: key,
      ResponseContentDisposition: disposition,
    }),
    { expiresIn: 120 },
  );
}

/** Size and stored content type of an uploaded object, or null when it is not there. */
export async function objectInfo(key: string): Promise<{ size: number; contentType: string } | null> {
  try {
    const head = await s3.send(new HeadObjectCommand({ Bucket: BUCKET, Key: key }));
    if (head.ContentLength == null) return null;
    return {
      size: head.ContentLength,
      contentType: (head.ContentType ?? "application/octet-stream").slice(0, 200),
    };
  } catch {
    return null;
  }
}

export async function deleteObject(key: string): Promise<void> {
  await s3.send(new DeleteObjectCommand({ Bucket: BUCKET, Key: key }));
}

export function formatBytes(bytes: number | null | undefined): string {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
