"use server";

import { eq } from "drizzle-orm";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { auth } from "@/lib/auth/server";
import { db } from "@/lib/db";
import { tutors } from "@/lib/db/schema";
import { CURRENCIES, parseMoney } from "@/lib/money";
import { requireTutor } from "@/lib/session";
import { isValidTimezone } from "@/lib/time";
import { newToken } from "@/lib/tokens";
import { safeHttpUrl } from "@/lib/urls";
import { done, fail, type ActionResult } from "./result";

const settingsInput = z.object({
  name: z.string().trim().min(1, "Enter the name families know you by.").max(80),
  timezone: z.string().refine(isValidTimezone, "Choose a time zone."),
  currency: z.enum(CURRENCIES.map((c) => c[0]) as [string, ...string[]], "Choose a currency."),
  rate: z.string().trim().max(12),
  lessonMinutes: z.coerce.number().int().min(10, "A lesson is at least 10 minutes.").max(480),
  meetingUrl: z.string().trim().max(500),
  paymentNote: z.string().trim().max(600),
});

async function save(form: FormData, onboarding: boolean): Promise<ActionResult> {
  const tutor = await requireTutor();
  const parsed = settingsInput.safeParse({
    name: String(form.get("name") ?? ""),
    timezone: String(form.get("timezone") ?? ""),
    currency: String(form.get("currency") ?? ""),
    rate: String(form.get("rate") ?? ""),
    lessonMinutes: String(form.get("lessonMinutes") ?? "60"),
    meetingUrl: String(form.get("meetingUrl") ?? ""),
    paymentNote: String(form.get("paymentNote") ?? ""),
  });
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const input = parsed.data;

  const rateCents = input.rate ? parseMoney(input.rate) : 0;
  if (rateCents === null) return fail("Enter your hourly rate as a number, like 45 or 45.50.");

  let meetingUrl: string | null = null;
  if (input.meetingUrl) {
    meetingUrl = safeHttpUrl(input.meetingUrl);
    if (!meetingUrl) return fail("The meeting link must be a web address, like https://meet.google.com/abc.");
  }

  await db
    .update(tutors)
    .set({
      name: input.name,
      timezone: input.timezone,
      currency: input.currency,
      rateCents,
      lessonMinutes: input.lessonMinutes,
      meetingUrl,
      paymentNote: input.paymentNote || null,
      ...(onboarding ? { onboardedAt: new Date() } : {}),
    })
    .where(eq(tutors.userId, tutor.userId));
  return done();
}

export async function saveSettings(form: FormData): Promise<ActionResult> {
  const result = await save(form, false);
  if (result.ok) refresh();
  return result;
}

export async function finishSetup(form: FormData): Promise<ActionResult> {
  const result = await save(form, true);
  if (!result.ok) return result;
  redirect("/today");
}

/** Makes a new calendar feed address. Calendars subscribed to the old one stop updating. */
export async function rotateCalendarLink(): Promise<ActionResult> {
  const tutor = await requireTutor();
  await db.update(tutors).set({ calendarToken: newToken() }).where(eq(tutors.userId, tutor.userId));
  refresh();
  return done();
}

export async function signOut(): Promise<void> {
  await auth.signOut();
  redirect("/auth/sign-in");
}
