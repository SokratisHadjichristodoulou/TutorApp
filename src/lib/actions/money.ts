"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { parseMoney } from "@/lib/money";
import { requireTutor } from "@/lib/session";
import { maybe, must } from "@/lib/supabase/must";
import { createClient } from "@/lib/supabase/server";
import { isValidDay } from "@/lib/time";
import { isUuid } from "@/lib/tokens";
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

  const supabase = await createClient();
  const student = maybe(
    await supabase
      .from("students")
      .select("id")
      .eq("id", input.studentId)
      .eq("tutor_id", tutor.userId)
      .maybeSingle(),
  );
  if (!student) return fail("That student no longer exists.");

  must(
    await supabase
      .from("transactions")
      .insert({
        tutor_id: tutor.userId,
        student_id: student.id,
        kind: input.kind,
        amount_cents: amountCents,
        occurred_on: input.day,
        method: input.kind === "payment" ? input.method || null : null,
        note: input.note || null,
      })
      .select("id"),
  );
  refresh();
  return done();
}

export async function deleteTransaction(id: string): Promise<ActionResult> {
  const tutor = await requireTutor();
  if (!isUuid(id)) return fail("That entry no longer exists.");
  const supabase = await createClient();
  must(
    await supabase
      .from("transactions")
      .delete()
      .eq("id", id)
      .eq("tutor_id", tutor.userId)
      .select("id"),
  );
  refresh();
  return done();
}
