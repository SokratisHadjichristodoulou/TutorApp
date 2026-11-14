"use client";

import { createAuthClient } from "@neon/auth/next";

export const authClient = createAuthClient();

/** Turns whatever the auth client threw or returned into one sentence a person can act on. */
export function authErrorMessage(error: unknown, fallback: string): string {
  const body = (error as { error?: { code?: string; message?: string } } | null)?.error;
  const code = body?.code ?? (error as { code?: string } | null)?.code ?? "";
  const message =
    body?.message ?? (error as { message?: string } | null)?.message ?? "";

  if (/INVALID_EMAIL_OR_PASSWORD|invalid_credentials/i.test(code))
    return "That email and password don't match. Check both and try again.";
  if (/USER_ALREADY_EXISTS|user_already_exists/i.test(code))
    return "An account with that email already exists. Sign in instead.";
  if (/PASSWORD_TOO_SHORT|weak_password/i.test(code))
    return "Choose a password with at least 8 characters.";
  if (/INVALID_OTP|OTP_EXPIRED|otp_expired/i.test(code))
    return "That code is wrong or has expired. Ask for a new one.";
  if (/TOO_MANY|rate/i.test(code)) return "Too many attempts. Wait a minute and try again.";
  return message && message.length < 140 ? message : fallback;
}
