"use server";

import { and, eq, isNotNull } from "drizzle-orm";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { materials, students } from "@/lib/db/schema";
import { STUDENT_HUES } from "@/lib/hues";
import { parseMoney } from "@/lib/money";
import { requireTutor } from "@/lib/session";
import { deleteObject } from "@/lib/storage";
import { newToken } from "@/lib/tokens";
import { safeHttpUrl } from "@/lib/urls";
import { done, fail, ok, type ActionResult } from "./result";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => v || null);

const studentInput = z.object({
  name: z.string().trim().min(1, "Give the student a name.").max(80, "Keep the name under 80 characters."),
  subject: optionalText(80),
  parentName: optionalText(80),
  parentEmail: z
    .string()
    .trim()
    .max(160)
    .refine((v) => v === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "That email address doesn't look right.")
    .transform((v) => v || null),
  parentPhone: z
    .string()
    .trim()
    .max(32)
    .refine((v) => v === "" || /^\+?[\d\s().-]{6,}$/.test(v), "Use a phone number with the country code, like +31 6 1234 5678.")
    .transform((v) => v || null),
  rate: z.string().trim().max(12),
  lessonMinutes: z.string().trim().max(4),
  meetingUrl: z.string().trim().max(500),
  notes: optionalText(4000),
});

function read(form: FormData) {
  const entries: Record<string, string> = {};
  for (const key of Object.keys(studentInput.shape)) entries[key] = String(form.get(key) ?? "");
  return entries;
}

export async function saveStudent(
  id: string | null,
  form: FormData,
): Promise<ActionResult<{ id: string }>> {
  const tutor = await requireTutor();
  const parsed = studentInput.safeParse(read(form));
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const input = parsed.data;

  let rateCents: number | null = null;
  if (input.rate) {
    rateCents = parseMoney(input.rate);
    if (rateCents === null) return fail("Enter the hourly rate as a number, like 45 or 45.50.");
  }

  let lessonMinutes: number | null = null;
  if (input.lessonMinutes) {
    lessonMinutes = Number(input.lessonMinutes);
    if (!Number.isInteger(lessonMinutes) || lessonMinutes < 10 || lessonMinutes > 480)
      return fail("Lesson length must be between 10 and 480 minutes.");
  }

  let meetingUrl: string | null = null;
  if (input.meetingUrl) {
    meetingUrl = safeHttpUrl(input.meetingUrl);
    if (!meetingUrl) return fail("The meeting link must be a web address, like https://meet.google.com/abc.");
  }

  const values = {
    name: input.name,
    subject: input.subject,
    parentName: input.parentName,
    parentEmail: input.parentEmail,
    parentPhone: input.parentPhone,
    rateCents,
    lessonMinutes,
    meetingUrl,
    notes: input.notes,
  };

  if (id) {
    const [updated] = await db
      .update(students)
      .set(values)
      .where(and(eq(students.id, id), eq(students.tutorId, tutor.userId)))
      .returning({ id: students.id });
    if (!updated) return fail("That student no longer exists.");
    refresh();
    return ok({ id: updated.id });
  }

  const existing = await db
    .select({ hue: students.hue })
    .from(students)
    .where(eq(students.tutorId, tutor.userId));
  const used = new Map<number, number>();
  for (const s of existing) used.set(s.hue, (used.get(s.hue) ?? 0) + 1);
  let hue = 0;
  for (let i = 0; i < STUDENT_HUES.length; i++) {
    if ((used.get(i) ?? 0) < (used.get(hue) ?? 0)) hue = i;
  }

  const [created] = await db
    .insert(students)
    .values({ ...values, hue, tutorId: tutor.userId, portalToken: newToken() })
    .returning({ id: students.id });
  refresh();
  return ok({ id: created.id });
}

export async function setStudentArchived(id: string, archived: boolean): Promise<ActionResult> {
  const tutor = await requireTutor();
  await db
    .update(students)
    .set({ archivedAt: archived ? new Date() : null })
    .where(and(eq(students.id, id), eq(students.tutorId, tutor.userId)));
  refresh();
  return done();
}

/** Makes a new family link. The old one stops working at once. */
export async function rotatePortalLink(id: string): Promise<ActionResult> {
  const tutor = await requireTutor();
  await db
    .update(students)
    .set({ portalToken: newToken() })
    .where(and(eq(students.id, id), eq(students.tutorId, tutor.userId)));
  refresh();
  return done();
}

/** Removes the student with every lesson, file and payment. There is no undo. */
export async function deleteStudent(id: string): Promise<ActionResult> {
  const tutor = await requireTutor();
  const files = await db
    .select({ key: materials.storageKey })
    .from(materials)
    .where(
      and(
        eq(materials.studentId, id),
        eq(materials.tutorId, tutor.userId),
        isNotNull(materials.storageKey),
      ),
    );
  const [deleted] = await db
    .delete(students)
    .where(and(eq(students.id, id), eq(students.tutorId, tutor.userId)))
    .returning({ id: students.id });
  if (!deleted) return fail("That student no longer exists.");
  await Promise.allSettled(files.map((f) => deleteObject(f.key!)));
  redirect("/students");
}
