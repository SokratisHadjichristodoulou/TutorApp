"use server";

import { and, count, eq } from "drizzle-orm";
import { refresh } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { lessons, materials, students } from "@/lib/db/schema";
import { requireTutor } from "@/lib/session";
import {
  MAX_FILE_BYTES,
  cleanFileName,
  deleteObject,
  keyBelongsTo,
  newStorageKey,
  objectInfo,
  signUpload,
} from "@/lib/storage";
import { safeHttpUrl } from "@/lib/urls";
import { done, fail, ok, type ActionResult } from "./result";

const uploadInput = z.object({
  studentId: z.uuid(),
  fileName: z.string().min(1).max(300),
  size: z.number().int().positive(),
  contentType: z.string().max(200),
});

const MAX_FAMILY_FILES = 200;

async function ownStudent(tutorId: string, studentId: string) {
  const [student] = await db
    .select({ id: students.id })
    .from(students)
    .where(and(eq(students.id, studentId), eq(students.tutorId, tutorId)))
    .limit(1);
  return student;
}

async function ownLesson(tutorId: string, studentId: string, lessonId: string | null) {
  if (!lessonId) return null;
  const [lesson] = await db
    .select({ id: lessons.id })
    .from(lessons)
    .where(
      and(eq(lessons.id, lessonId), eq(lessons.tutorId, tutorId), eq(lessons.studentId, studentId)),
    )
    .limit(1);
  return lesson?.id ?? null;
}

/** Step 1 of an upload: get a short-lived URL the browser can send the file to. */
export async function startUpload(input: {
  studentId: string;
  fileName: string;
  size: number;
  contentType: string;
}): Promise<ActionResult<{ url: string; key: string; contentType: string }>> {
  const tutor = await requireTutor();
  const parsed = uploadInput.safeParse(input);
  if (!parsed.success) return fail("That file can't be uploaded.");
  if (parsed.data.size > MAX_FILE_BYTES) return fail("Files can be up to 25 MB.");
  if (!(await ownStudent(tutor.userId, parsed.data.studentId)))
    return fail("That student no longer exists.");

  const contentType = parsed.data.contentType || "application/octet-stream";
  const key = newStorageKey(tutor.userId, parsed.data.studentId, parsed.data.fileName);
  const url = await signUpload(key, contentType, parsed.data.size);
  return ok({ url, key, contentType });
}

/** Step 2: the file is in storage, record it against the student. */
export async function finishUpload(input: {
  studentId: string;
  key: string;
  fileName: string;
  contentType: string;
  lessonId?: string | null;
}): Promise<ActionResult> {
  const tutor = await requireTutor();
  if (!keyBelongsTo(input.key, tutor.userId, input.studentId))
    return fail("That upload doesn't belong to this student.");
  if (!(await ownStudent(tutor.userId, input.studentId)))
    return fail("That student no longer exists.");

  // Trust what storage says about the object, not what the browser claims.
  const stored = await objectInfo(input.key);
  if (!stored) return fail("The upload didn't finish. Try again.");
  if (stored.size > MAX_FILE_BYTES) {
    await deleteObject(input.key);
    return fail("Files can be up to 25 MB.");
  }

  const fileName = cleanFileName(input.fileName);
  await db.insert(materials).values({
    tutorId: tutor.userId,
    studentId: input.studentId,
    lessonId: await ownLesson(tutor.userId, input.studentId, input.lessonId ?? null),
    kind: "file",
    title: fileName,
    storageKey: input.key,
    fileName,
    mimeType: stored.contentType,
    sizeBytes: stored.size,
  });
  refresh();
  return done();
}

const linkInput = z.object({
  studentId: z.uuid(),
  title: z.string().trim().max(160),
  url: z.string().trim().min(1, "Paste the link.").max(2000),
});

export async function addLink(form: FormData): Promise<ActionResult> {
  const tutor = await requireTutor();
  const parsed = linkInput.safeParse({
    studentId: String(form.get("studentId") ?? ""),
    title: String(form.get("title") ?? ""),
    url: String(form.get("url") ?? ""),
  });
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const url = safeHttpUrl(parsed.data.url);
  if (!url) return fail("That doesn't look like a web address. It should start with https://");
  if (!(await ownStudent(tutor.userId, parsed.data.studentId)))
    return fail("That student no longer exists.");

  await db.insert(materials).values({
    tutorId: tutor.userId,
    studentId: parsed.data.studentId,
    kind: "link",
    title: parsed.data.title || new URL(url).hostname.replace(/^www\./, ""),
    url,
  });
  refresh();
  return done();
}

const noteInput = z.object({
  studentId: z.uuid(),
  title: z.string().trim().min(1, "Give the note a title.").max(160),
  body: z.string().trim().min(1, "Write the note.").max(8000),
});

export async function addNote(form: FormData): Promise<ActionResult> {
  const tutor = await requireTutor();
  const parsed = noteInput.safeParse({
    studentId: String(form.get("studentId") ?? ""),
    title: String(form.get("title") ?? ""),
    body: String(form.get("body") ?? ""),
  });
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  if (!(await ownStudent(tutor.userId, parsed.data.studentId)))
    return fail("That student no longer exists.");

  await db.insert(materials).values({
    tutorId: tutor.userId,
    studentId: parsed.data.studentId,
    kind: "note",
    title: parsed.data.title,
    body: parsed.data.body,
  });
  refresh();
  return done();
}

export async function setMaterialShared(id: string, shared: boolean): Promise<ActionResult> {
  const tutor = await requireTutor();
  await db
    .update(materials)
    .set({ shared })
    .where(and(eq(materials.id, id), eq(materials.tutorId, tutor.userId)));
  refresh();
  return done();
}

export async function renameMaterial(id: string, title: string): Promise<ActionResult> {
  const tutor = await requireTutor();
  const clean = title.trim().slice(0, 160);
  if (!clean) return fail("Give it a name.");
  await db
    .update(materials)
    .set({ title: clean })
    .where(and(eq(materials.id, id), eq(materials.tutorId, tutor.userId)));
  refresh();
  return done();
}

export async function deleteMaterial(id: string): Promise<ActionResult> {
  const tutor = await requireTutor();
  const [removed] = await db
    .delete(materials)
    .where(and(eq(materials.id, id), eq(materials.tutorId, tutor.userId)))
    .returning({ key: materials.storageKey });
  if (removed?.key) await deleteObject(removed.key).catch(() => undefined);
  refresh();
  return done();
}

/* ------------------------------------------------------------------------------------------ */
/* Family uploads. No account: the secret in the family link is the permission.               */
/* ------------------------------------------------------------------------------------------ */

async function studentByToken(token: string) {
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(token)) return null;
  const [student] = await db
    .select({ id: students.id, tutorId: students.tutorId, archivedAt: students.archivedAt })
    .from(students)
    .where(eq(students.portalToken, token))
    .limit(1);
  return student && !student.archivedAt ? student : null;
}

export async function startFamilyUpload(input: {
  token: string;
  fileName: string;
  size: number;
  contentType: string;
}): Promise<ActionResult<{ url: string; key: string; contentType: string }>> {
  const student = await studentByToken(input.token);
  if (!student) return fail("This link is no longer active. Ask your tutor for a new one.");
  if (typeof input.fileName !== "string" || !input.fileName || input.fileName.length > 300)
    return fail("That file can't be uploaded.");
  if (!Number.isInteger(input.size) || input.size <= 0) return fail("That file is empty.");
  if (input.size > MAX_FILE_BYTES) return fail("Files can be up to 25 MB.");

  const [{ total }] = await db
    .select({ total: count() })
    .from(materials)
    .where(and(eq(materials.studentId, student.id), eq(materials.fromFamily, true)));
  if (total >= MAX_FAMILY_FILES)
    return fail("This page has reached its upload limit. Ask your tutor to clear some files.");

  const contentType = (input.contentType || "application/octet-stream").slice(0, 200);
  const key = newStorageKey(student.tutorId, student.id, input.fileName);
  const url = await signUpload(key, contentType, input.size);
  return ok({ url, key, contentType });
}

export async function finishFamilyUpload(input: {
  token: string;
  key: string;
  fileName: string;
  contentType: string;
}): Promise<ActionResult> {
  const student = await studentByToken(input.token);
  if (!student) return fail("This link is no longer active. Ask your tutor for a new one.");
  if (!keyBelongsTo(input.key, student.tutorId, student.id))
    return fail("That upload doesn't belong to this page.");

  const stored = await objectInfo(input.key);
  if (!stored) return fail("The upload didn't finish. Try again.");
  if (stored.size > MAX_FILE_BYTES) {
    await deleteObject(input.key);
    return fail("Files can be up to 25 MB.");
  }

  // The same object must not be recorded twice.
  const [existing] = await db
    .select({ id: materials.id })
    .from(materials)
    .where(eq(materials.storageKey, input.key))
    .limit(1);
  if (existing) return done();

  const fileName = cleanFileName(input.fileName);
  await db.insert(materials).values({
    tutorId: student.tutorId,
    studentId: student.id,
    kind: "file",
    title: fileName,
    storageKey: input.key,
    fileName,
    mimeType: stored.contentType,
    sizeBytes: stored.size,
    fromFamily: true,
  });
  refresh();
  return done();
}
