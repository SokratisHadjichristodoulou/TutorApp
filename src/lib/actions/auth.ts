import { homeOf, inviteNext, readKind } from "@/lib/accounts";
import { isSupabaseConfigured } from "@/lib/env";
import { redirect } from "@/lib/live";
import { accountKind, forgetTutor } from "@/lib/session";
import { createClient } from "@/lib/supabase/browser";
import { appOrigin } from "@/lib/urls";
import { fail, ok, type ActionResult } from "./result";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const NOT_CONFIGURED = "Sign-in isn't set up on this site yet.";

type AuthError = { message?: string; status?: number; code?: string } | null;

/** One sentence a person can act on, whatever the sign-in service answered. */
function explain(error: AuthError, fallback: string): string {
  const code = error?.code ?? "";
  if (code === "invalid_credentials") return "That email and password don't match. Check both and try again.";
  if (code === "email_not_confirmed") return "Confirm your email first: open the link we sent you, then sign in.";
  if (code === "user_already_exists" || code === "email_exists")
    return "An account with that email already exists. Sign in instead.";
  if (code === "weak_password") return "Choose a stronger password with at least 8 characters.";
  if (code === "same_password") return "Choose a password you haven't used here before.";
  if (code === "over_email_send_rate_limit" || code === "over_request_rate_limit" || error?.status === 429)
    return "Too many attempts. Wait a few minutes and try again.";
  if (code === "signup_disabled") return "New accounts are switched off on this site.";
  return fallback;
}

function readEmail(form: FormData): string | null {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  return email.length <= 254 && EMAIL.test(email) ? email : null;
}

export async function signIn(form: FormData): Promise<ActionResult> {
  if (!isSupabaseConfigured()) return fail(NOT_CONFIGURED);
  const email = readEmail(form);
  const password = String(form.get("password") ?? "");
  if (!email || !password) return fail("Enter your email and password.");

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return fail(explain(error, "We couldn't sign you in. Try again."));
  forgetTutor();
  // Back to the invite that sent them here, where it is added to their account. Otherwise each
  // kind of account starts on its own page: Today for a tutor, Home for a parent or student.
  const invite = inviteNext(form.get("next"));
  return redirect(invite?.path ?? homeOf((await accountKind()) ?? "tutor"));
}

/** Creates the account. When the project asks new users to confirm their email, says so. */
export async function signUp(form: FormData): Promise<ActionResult<{ confirmEmail: boolean }>> {
  if (!isSupabaseConfigured()) return fail(NOT_CONFIGURED);
  const name = String(form.get("name") ?? "").trim().slice(0, 80);
  // Signing up from a tutor's invite: the invite says which kind of account, and is where they go next.
  const invite = inviteNext(form.get("next"));
  // Kept by the database from the user's details as the account is made (accounts).
  const kind = invite?.kind ?? readKind(form.get("kind"));
  const email = readEmail(form);
  const password = String(form.get("password") ?? "");
  if (!name) return fail("Enter your name.");
  if (!email) return fail("That email address doesn't look right.");
  if (password.length < 8) return fail("Choose a password with at least 8 characters.");

  // A new tutor sets up first; a parent or student goes to the invite they came from, or home.
  const firstPage = invite?.path ?? (kind === "tutor" ? "/welcome" : "/home");
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { name, kind },
      emailRedirectTo: `${appOrigin()}/auth/callback?next=${encodeURIComponent(firstPage)}`,
    },
  });
  if (error) return fail(explain(error, "We couldn't create the account. Try again."));
  if (data.session) {
    forgetTutor();
    return redirect(firstPage);
  }
  return ok({ confirmEmail: true });
}

/** Emails a link that signs the tutor in and takes them to the "new password" screen. */
export async function requestPasswordReset(form: FormData): Promise<ActionResult> {
  if (!isSupabaseConfigured()) return fail(NOT_CONFIGURED);
  const email = readEmail(form);
  if (!email) return fail("That email address doesn't look right.");

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${appOrigin()}/auth/callback?next=${encodeURIComponent("/auth/new-password")}`,
  });
  // Never reveal whether an address has an account; only report being rate limited.
  if (error && (error.status === 429 || error.code === "over_email_send_rate_limit"))
    return fail(explain(error, "Too many attempts. Wait a few minutes and try again."));
  return ok(undefined);
}

export async function setNewPassword(form: FormData): Promise<ActionResult> {
  if (!isSupabaseConfigured()) return fail(NOT_CONFIGURED);
  const password = String(form.get("password") ?? "");
  if (password.length < 8) return fail("Choose a password with at least 8 characters.");

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return fail("This reset link has expired. Ask for a new one.");

  const { error } = await supabase.auth.updateUser({ password });
  if (error) return fail(explain(error, "We couldn't change the password. Try again."));
  forgetTutor();
  return redirect(homeOf((await accountKind()) ?? "tutor"));
}
