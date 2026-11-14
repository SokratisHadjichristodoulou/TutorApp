"use client";

import type { EmailOtpType } from "@supabase/supabase-js";
import { useEffect } from "react";
import { isSupabaseConfigured } from "@/lib/env";
import { redirect } from "@/lib/live";
import { forgetTutor } from "@/lib/session";
import { createClient } from "@/lib/supabase/browser";
import { safeNext } from "@/lib/urls";

/**
 * Where links in emails land (confirm your address, reset your password).
 * Handles both link styles Supabase can send:
 *   ?code=...                      (PKCE; same browser that asked for the email)
 *   ?token_hash=...&type=recovery  (works on any device; needs the email template in the README)
 */
async function land(): Promise<never> {
  const params = new URLSearchParams(window.location.search);
  const next = safeNext(params.get("next"));
  const failed = () => redirect("/auth/sign-in?error=link");
  if (!isSupabaseConfigured()) return failed();

  const supabase = createClient();
  const tokenHash = params.get("token_hash");
  const type = params.get("type") as EmailOtpType | null;
  if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
    if (error) return failed();
  } else if (!params.get("code")) {
    return failed();
  }
  // A ?code= is exchanged by the Supabase client itself as it starts; reading the session waits
  // for that to finish.
  const { data } = await supabase.auth.getSession();
  if (!data.session) return failed();
  forgetTutor();
  return redirect(next);
}

export default function AuthCallbackPage() {
  useEffect(() => {
    void land();
  }, []);
  return (
    <p role="status" className="text-ink-2">
      Signing you in…
    </p>
  );
}
