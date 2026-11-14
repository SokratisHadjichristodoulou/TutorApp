import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { appOrigin, safeNext } from "@/lib/urls";

/**
 * Where links in emails land (confirm your address, reset your password).
 * Handles both link styles Supabase can send:
 *   ?code=...                      (PKCE; same browser that asked for the email)
 *   ?token_hash=...&type=recovery  (works on any device; needs the email template in the README)
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const origin = await appOrigin();
  const next = safeNext(params.get("next"));
  const failed = () => NextResponse.redirect(`${origin}/auth/sign-in?error=link`);

  if (!isSupabaseConfigured()) return failed();

  const supabase = await createClient();
  const code = params.get("code");
  const tokenHash = params.get("token_hash");
  const type = params.get("type") as EmailOtpType | null;

  const { error } = code
    ? await supabase.auth.exchangeCodeForSession(code)
    : tokenHash && type
      ? await supabase.auth.verifyOtp({ token_hash: tokenHash, type })
      : { error: new Error("missing code") };
  if (error) return failed();

  return NextResponse.redirect(`${origin}${next}`);
}
