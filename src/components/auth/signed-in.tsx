"use client";

import { useEffect } from "react";
import { homeOf } from "@/lib/accounts";
import { redirect } from "@/lib/live";
import { accountKind } from "@/lib/session";

/**
 * Someone already signed in has no use for the sign-in form: send them to their own start page,
 * Today for a tutor, Home for a parent or student.
 */
export function SignedInGoesHome() {
  useEffect(() => {
    void accountKind().then((kind) => (kind ? redirect(homeOf(kind)) : undefined));
  }, []);
  return null;
}
