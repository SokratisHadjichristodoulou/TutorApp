"use server";

import { and, eq } from "drizzle-orm";
import { refresh } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { students, transactions } from "@/lib/db/schema";
import { parseMoney } from "@/lib/money";
import { requireTutor } from "@/lib/session";
import { isValidDay } from "@/lib/time";
import { done, fail, type ActionResult } from "./result";

const moneyInput = z.object({
  studentId: z.uuid("Choose a student."),
  kind: z.enum(["payment", "charge"]),
  amount: z.string().trim().min(1, "Enter an amount."),
  day: z.string().refine(isValidDay, "Choose a date."),
  method: z.string().trim().max(40),
  note: z.string().trim().max(200),
});

/** Records money received, or an extra charge that isn't a lesson (books, an opening balance). */
export async function addTransaction(form: FormData): Promise<ActionResult> {
  const tutor = await requireTutor();
  const parsed = moneyInput.safeParse({
    studentId: String(form.get("studentId") ?? ""),
    kind: String(form.get("kind") ?? "payment"),
    amount: String(form.get("amount") ?? ""),
    day: String(form.get("day") ?? ""),
    method: String(form.get("method") ?? ""),
    note: String(form.get("note") ?? ""),
  });
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const input = parsed.data;

  const amountCents = parseMoney(input.amount);
  if (amountCents === null || amountCents <= 0)
    return fail("Enter the amount as a number above zero, like 90 or 90.50.");

  const [student] = await db
    .select({ id: students.id })
    .from(students)
    .where(and(eq(students.id, input.studentId), eq(students.tutorId, tutor.userId)))
    .limit(1);
  if (!student) return fail("That student no longer exists.");

  await db.insert(transactions).values({
    tutorId: tutor.userId,
    studentId: student.id,
    kind: input.kind,
    amountCents,
    occurredOn: input.day,
    method: input.kind === "payment" ? input.method || null : null,
    note: input.note || null,
  });
  refresh();
  return done();
}

export async function deleteTransaction(id: string): Promise<ActionResult> {
  const tutor = await requireTutor();
  await db
    .delete(transactions)
    .where(and(eq(transactions.id, id), eq(transactions.tutorId, tutor.userId)));
  refresh();
  return done();
}
