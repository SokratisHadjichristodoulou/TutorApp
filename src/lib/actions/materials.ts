"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { requireTutor } from "@/lib/session";
import {
  MAX_FILE_BYTES,
  cleanFileName,
  deleteObjects,
  keyBelongsTo,
  newStorageKey,
  objectInfo,
  signUpload,
} from "@/lib/storage";
import { createAdminClient } from "@/lib/supabase/admin";
import { maybe, must } from "@/lib/supabase/must";
import { createClient } from "@/lib/supabase/server";
import { isToken, isUuid } from "@/lib/tokens";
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
  if (!isUuid(studentId)) return null;
  const supabase = await createClient();
  return maybe(
    await supabase
      .from("students")
      .select("id")
      .eq("id", studentId)
      .eq("tutor_id", tutorId)
      .maybeSingle(),
  );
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
  const url = await signUpload(key);
  return ok({ url, key, contentType });
}

/** Step 2: the file is in storage, record it against the student. */
export async function finishUpload(input: {
  studentId: string;
  key: string;
  fileName: string;
  contentType: string;
}): Promise<ActionResult> {
  const tutor = await requireTutor();
  if (typeof input.key !== "string" || !keyBelongsTo(input.key, tutor.userId, input.studentId))
    return fail("That upload doesn't belong to this student.");
  if (!(await ownStudent(tutor.userId, input.studentId)))
    return fail("That student no longer exists.");

  // Trust what storage says about the object, not what the browser claims.
  const stored = await objectInfo(input.key);
  if (!stored) return fail("The upload didn't finish. Try again.");
  if (stored.size > MAX_FILE_BYTES) {
    await deleteObjects([input.key]);
    return fail("Files can be up to 25 MB.");
  }

  const fileName = cleanFileName(String(input.fileName ?? ""));
  const supabase = await createClient();
  const { error } = await supabase.from("materials").insert({
    tutor_id: tutor.userId,
    student_id: input.studentId,
    kind: "file",
    title: fileName,
    storage_key: input.key,
    file_name: fileName,
    mime_type: stored.contentType,
    size_bytes: stored.size,
  });
  // 23505: this object was already recorded (a double submit). Nothing more to do.
  if (error && error.code !== "23505") throw new Error(error.message);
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

  const supabase = await createClient();
  must(
    await supabase
      .from("materials")
      .insert({
        tutor_id: tutor.userId,
        student_id: parsed.data.studentId,
        kind: "link",
        title: parsed.data.title || new URL(url).hostname.replace(/^www\./, ""),
        url,
      })
      .select("id"),
  );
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

  const supabase = await createClient();
  must(
    await supabase
      .from("materials")
      .insert({
        tutor_id: tutor.userId,
        student_id: parsed.data.studentId,
        kind: "note",
        title: parsed.data.title,
        body: parsed.data.body,
      })
      .select("id"),
  );
  refresh();
  return done();
}

export async function setMaterialShared(id: string, shared: boolean): Promise<ActionResult> {
  const tutor = await requireTutor();
  if (!isUuid(id)) return fail("That item no longer exists.");
  const supabase = await createClient();
  must(
    await supabase
      .from("materials")
      .update({ shared: Boolean(shared) })
      .eq("id", id)
      .eq("tutor_id", tutor.userId)
      .select("id"),
  );
  refresh();
  return done();
}

export async function renameMaterial(id: string, title: string): Promise<ActionResult> {
  const tutor = await requireTutor();
  if (!isUuid(id)) return fail("That item no longer exists.");
  const clean = String(title ?? "").trim().slice(0, 160);
  if (!clean) return fail("Give it a name.");
  const supabase = await createClient();
  must(
    await supabase
      .from("materials")
      .update({ title: clean })
      .eq("id", id)
      .eq("tutor_id", tutor.userId)
      .select("id"),
  );
  refresh();
  return done();
}

export async function deleteMaterial(id: string): Promise<ActionResult> {
  const tutor = await requireTutor();
  if (!isUuid(id)) return fail("That item no longer exists.");
  const supabase = await createClient();
  const removed = must(
    await supabase
      .from("materials")
      .delete()
      .eq("id", id)
      .eq("tutor_id", tutor.userId)
      .select("storage_key"),
  );
  const keys = removed.map((r) => r.storage_key).filter((k): k is string => Boolean(k));
  await deleteObjects(keys).catch(() => undefined);
  refresh();
  return done();
}

/* ------------------------------------------------------------------------------------------ */
/* Student uploads. No account: the secret in the student's link is the permission, so these   */
/* use the service role and must stay scoped to the one student that link belongs to.          */
/* ------------------------------------------------------------------------------------------ */

async function studentByToken(token: string) {
  if (typeof token !== "string" || !isToken(token)) return null;
  const admin = createAdminClient();
  const student = maybe(
    await admin
      .from("students")
      .select("id, tutor_id, archived_at")
      .eq("student_token", token)
      .maybeSingle(),
  );
  return student && !student.archived_at ? student : null;
}

export async function startStudentUpload(input: {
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

  const admin = createAdminClient();
  const { count } = await admin
    .from("materials")
    .select("id", { count: "exact", head: true })
    .eq("student_id", student.id)
    .eq("from_family", true);
  if ((count ?? 0) >= MAX_FAMILY_FILES)
    return fail("This page has reached its upload limit. Ask your tutor to clear some files.");

  const contentType = (String(input.contentType ?? "") || "application/octet-stream").slice(0, 200);
  const key = newStorageKey(student.tutor_id, student.id, input.fileName);
  const url = await signUpload(key);
  return ok({ url, key, contentType });
}

export async function finishStudentUpload(input: {
  token: string;
  key: string;
  fileName: string;
  contentType: string;
}): Promise<ActionResult> {
  const student = await studentByToken(input.token);
  if (!student) return fail("This link is no longer active. Ask your tutor for a new one.");
  if (typeof input.key !== "string" || !keyBelongsTo(input.key, student.tutor_id, student.id))
    return fail("That upload doesn't belong to this page.");

  const stored = await objectInfo(input.key);
  if (!stored) return fail("The upload didn't finish. Try again.");
  if (stored.size > MAX_FILE_BYTES) {
    await deleteObjects([input.key]);
    return fail("Files can be up to 25 MB.");
  }

  const fileName = cleanFileName(String(input.fileName ?? ""));
  const admin = createAdminClient();
  const { error } = await admin.from("materials").insert({
    tutor_id: student.tutor_id,
    student_id: student.id,
    kind: "file",
    title: fileName,
    storage_key: input.key,
    file_name: fileName,
    mime_type: stored.contentType,
    size_bytes: stored.size,
    from_family: true,
  });
  if (error && error.code !== "23505") throw new Error(error.message);
  refresh();
  return done();
}
