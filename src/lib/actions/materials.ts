import { z } from "zod";
import { refresh } from "@/lib/live";
import { requireTutor } from "@/lib/session";
import {
  MAX_FILE_BYTES,
  deleteObjects,
  finishLinkUpload,
  finishTutorUpload,
  startLinkUpload,
  startTutorUpload,
  type MaterialOwner,
  type UploadTicket,
} from "@/lib/storage";
import { maybe, must } from "@/lib/supabase/must";
import { createClient } from "@/lib/supabase/browser";
import { isUuid } from "@/lib/tokens";
import { safeHttpUrl } from "@/lib/urls";
import { done, fail, ok, type ActionResult } from "./result";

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

async function ownGroup(tutorId: string, groupId: string) {
  if (!isUuid(groupId)) return null;
  const supabase = await createClient();
  return maybe(
    await supabase.from("groups").select("id").eq("id", groupId).eq("tutor_id", tutorId).maybeSingle(),
  );
}

/**
 * Whose a new link or note is, from the form: `studentId` for one student, `groupId` for every
 * student in a group. Checked to be this tutor's own.
 */
async function ownerFromForm(
  tutorId: string,
  form: FormData,
): Promise<{ student_id: string } | { group_id: string } | string> {
  const groupId = String(form.get("groupId") ?? "");
  if (groupId) return (await ownGroup(tutorId, groupId)) ? { group_id: groupId } : "That group no longer exists.";
  const studentId = String(form.get("studentId") ?? "");
  return (await ownStudent(tutorId, studentId)) ? { student_id: studentId } : "That student no longer exists.";
}

type UploadInput = { fileName: string; size: number; contentType: string };

/**
 * Uploads go through this site's Worker (src/worker): it checks who is asking, then signs a
 * short-lived URL the browser sends the file to, and records the file once storage has it.
 */

/** Step 1 of an upload: get a short-lived URL the browser can send the file to. */
export async function startUpload(input: UploadInput & MaterialOwner): Promise<ActionResult<UploadTicket>> {
  if (input.size > MAX_FILE_BYTES) return fail("Files can be up to 25 MB.");
  return startTutorUpload(input);
}

/** Step 2: the file is in storage, record it against the student or the group. */
export async function finishUpload(
  input: MaterialOwner & { key: string; fileName: string; contentType: string; setId?: string },
): Promise<ActionResult> {
  const owner = "groupId" in input ? { groupId: input.groupId } : { studentId: input.studentId };
  const result = await finishTutorUpload({
    ...owner,
    key: input.key,
    fileName: input.fileName,
    ...(input.setId ? { setId: input.setId } : {}),
  });
  if (!result.ok) return result;
  refresh();
  return done();
}

const linkInput = z.object({
  title: z.string().trim().max(160),
  url: z.string().trim().min(1, "Paste the link.").max(2000),
});

export async function addLink(form: FormData): Promise<ActionResult> {
  const tutor = await requireTutor();
  const parsed = linkInput.safeParse({
    title: String(form.get("title") ?? ""),
    url: String(form.get("url") ?? ""),
  });
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const url = safeHttpUrl(parsed.data.url);
  if (!url) return fail("That doesn't look like a web address. It should start with https://");
  const owner = await ownerFromForm(tutor.userId, form);
  if (typeof owner === "string") return fail(owner);

  const supabase = await createClient();
  must(
    await supabase
      .from("materials")
      .insert({
        tutor_id: tutor.userId,
        ...owner,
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
  title: z.string().trim().min(1, "Give the note a title.").max(160),
  body: z.string().trim().min(1, "Write the note.").max(8000),
});

export async function addNote(form: FormData): Promise<ActionResult> {
  const tutor = await requireTutor();
  const parsed = noteInput.safeParse({
    title: String(form.get("title") ?? ""),
    body: String(form.get("body") ?? ""),
  });
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const owner = await ownerFromForm(tutor.userId, form);
  if (typeof owner === "string") return fail(owner);

  const supabase = await createClient();
  must(
    await supabase
      .from("materials")
      .insert({
        tutor_id: tutor.userId,
        ...owner,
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
/* Lessons on the shelf: several files under one title and a few words. In the database they    */
/* are material_sets, so they are never confused with scheduled lessons.                         */
/* ------------------------------------------------------------------------------------------ */

const setInput = z.object({
  title: z.string().trim().min(1, "Give the lesson a title.").max(160),
  description: z.string().trim().max(1000, "Keep the description under 1000 characters."),
});

/** A new, empty lesson on a student's or a group's shelf. Its files are uploaded into it next. */
export async function createMaterialSet(
  owner: MaterialOwner,
  input: { title: string; description: string },
): Promise<ActionResult<{ id: string }>> {
  const tutor = await requireTutor();
  const parsed = setInput.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const form = new FormData();
  if ("groupId" in owner) form.set("groupId", owner.groupId);
  else form.set("studentId", owner.studentId);
  const whose = await ownerFromForm(tutor.userId, form);
  if (typeof whose === "string") return fail(whose);
  const supabase = await createClient();
  const [row] = must(
    await supabase
      .from("material_sets")
      .insert({
        tutor_id: tutor.userId,
        ...whose,
        title: parsed.data.title,
        description: parsed.data.description || null,
      })
      .select("id"),
  );
  refresh();
  return ok({ id: row.id });
}

export async function updateMaterialSet(
  id: string,
  input: { title: string; description: string },
): Promise<ActionResult> {
  const tutor = await requireTutor();
  if (!isUuid(id)) return fail("That lesson no longer exists.");
  const parsed = setInput.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const supabase = await createClient();
  const updated = must(
    await supabase
      .from("material_sets")
      .update({ title: parsed.data.title, description: parsed.data.description || null })
      .eq("id", id)
      .eq("tutor_id", tutor.userId)
      .select("id"),
  );
  if (updated.length === 0) return fail("That lesson no longer exists.");
  refresh();
  return done();
}

/** Shows or hides every file of a lesson at once. */
export async function setMaterialSetShared(id: string, shared: boolean): Promise<ActionResult> {
  const tutor = await requireTutor();
  if (!isUuid(id)) return fail("That lesson no longer exists.");
  const supabase = await createClient();
  must(
    await supabase
      .from("materials")
      .update({ shared: Boolean(shared) })
      .eq("set_id", id)
      .eq("tutor_id", tutor.userId)
      .select("id"),
  );
  refresh();
  return done();
}

/** Deletes a lesson with everything in it, files included. */
export async function deleteMaterialSet(id: string): Promise<ActionResult> {
  const tutor = await requireTutor();
  if (!isUuid(id)) return fail("That lesson no longer exists.");
  const supabase = await createClient();
  const removed = must(
    await supabase
      .from("materials")
      .delete()
      .eq("set_id", id)
      .eq("tutor_id", tutor.userId)
      .select("storage_key"),
  );
  must(await supabase.from("material_sets").delete().eq("id", id).eq("tutor_id", tutor.userId).select("id"));
  const keys = removed.map((r) => r.storage_key).filter((k): k is string => Boolean(k));
  await deleteObjects(keys).catch(() => undefined);
  refresh();
  return done();
}

/**
 * Files items under a lesson on their own shelf, or (`setId` null) takes them out of their lesson.
 * Several at once: everything the tutor ticked.
 */
export async function moveMaterials(ids: string[], setId: string | null): Promise<ActionResult> {
  const tutor = await requireTutor();
  const unique = [...new Set(ids)];
  if (unique.length === 0 || unique.length > 500 || !unique.every(isUuid) || (setId !== null && !isUuid(setId)))
    return fail("Those items no longer exist.");
  const supabase = await createClient();
  const found = must(
    await supabase.from("materials").select("id, student_id, group_id").eq("tutor_id", tutor.userId).in("id", unique),
  );
  if (found.length !== unique.length) return fail("Some of those items no longer exist. Try again.");
  if (setId) {
    const set = maybe(
      await supabase
        .from("material_sets")
        .select("student_id, group_id")
        .eq("id", setId)
        .eq("tutor_id", tutor.userId)
        .maybeSingle(),
    );
    if (!set) return fail("That lesson no longer exists.");
    // Only within one shelf: a student's file never ends up in another student's lesson.
    if (found.some((item) => item.student_id !== set.student_id || item.group_id !== set.group_id))
      return fail("That lesson is on another shelf.");
  }
  must(
    await supabase
      .from("materials")
      .update({ set_id: setId })
      .eq("tutor_id", tutor.userId)
      .in("id", unique)
      .select("id"),
  );
  refresh();
  return done();
}

/* ------------------------------------------------------------------------------------------ */
/* Student uploads. No account: the secret in the student's link is the permission, and the     */
/* Worker checks it and keeps the upload scoped to the one student that link belongs to.        */
/* ------------------------------------------------------------------------------------------ */

export async function startStudentUpload(input: UploadInput & { token: string }): Promise<ActionResult<UploadTicket>> {
  if (input.size > MAX_FILE_BYTES) return fail("Files can be up to 25 MB.");
  const { token, ...file } = input;
  return startLinkUpload(token, file);
}

export async function finishStudentUpload(input: {
  token: string;
  key: string;
  fileName: string;
  contentType: string;
}): Promise<ActionResult> {
  const result = await finishLinkUpload(input.token, { key: input.key, fileName: input.fileName });
  if (!result.ok) return result;
  refresh();
  return done();
}
