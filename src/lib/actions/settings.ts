import { z } from "zod";
import { redirect, refresh } from "@/lib/live";
import { CURRENCIES, parseMoney } from "@/lib/money";
import { forgetTutor, requireTutor } from "@/lib/session";
import { must } from "@/lib/supabase/must";
import { createClient } from "@/lib/supabase/browser";
import { isValidTimezone } from "@/lib/time";
import { newToken } from "@/lib/tokens";
import { safeHttpUrl } from "@/lib/urls";
import { done, fail, type ActionResult } from "./result";

const settingsInput = z.object({
  name: z.string().trim().min(1, "Enter the name parents know you by.").max(80),
  timezone: z.string().refine(isValidTimezone, "Choose a time zone."),
  currency: z.enum(CURRENCIES.map((c) => c[0]) as [string, ...string[]], "Choose a currency."),
  rate: z.string().trim().max(12),
  lessonMinutes: z.coerce.number().int().min(10, "A lesson is at least 10 minutes.").max(480),
  meetingUrl: z.string().trim().max(500),
  paymentNote: z.string().trim().max(600),
  phone: z
    .string()
    .trim()
    .max(32)
    .refine((v) => v === "" || /^\+?[\d\s().-]{6,}$/.test(v), "Use a phone number with the country code, like +31 6 1234 5678."),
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
    phone: String(form.get("phone") ?? ""),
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

  const supabase = await createClient();
  must(
    await supabase
      .from("tutors")
      .update({
        name: input.name,
        timezone: input.timezone,
        currency: input.currency,
        rate_cents: rateCents,
        lesson_minutes: input.lessonMinutes,
        meeting_url: meetingUrl,
        payment_note: input.paymentNote || null,
        phone: input.phone || null,
        ...(onboarding ? { onboarded_at: new Date().toISOString() } : {}),
      })
      .eq("user_id", tutor.userId)
      .select("user_id"),
  );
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
  forgetTutor();
  return redirect("/today");
}

/** Makes a new calendar feed address. Calendars subscribed to the old one stop updating. */
export async function rotateCalendarLink(): Promise<ActionResult> {
  const tutor = await requireTutor();
  const supabase = await createClient();
  must(
    await supabase
      .from("tutors")
      .update({ calendar_token: newToken() })
      .eq("user_id", tutor.userId)
      .select("user_id"),
  );
  refresh();
  return done();
}

export async function signOut(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  forgetTutor();
  return redirect("/auth/sign-in");
}
