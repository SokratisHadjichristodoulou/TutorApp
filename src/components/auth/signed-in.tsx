"use client";

import { useEffect } from "react";
import { homeOf, inviteNext } from "@/lib/accounts";
import { redirect } from "@/lib/live";
import { accountKind } from "@/lib/session";

/**
 * Someone already signed in has no use for the sign-in form: send them on to the invite they came
 * from, or to their own start page, Today for a tutor, Home for a parent or student.
 */
export function SignedInGoesHome() {
  useEffect(() => {
    const invite = inviteNext(new URLSearchParams(window.location.search).get("next"));
    void accountKind().then((kind) => (kind ? redirect(invite?.path ?? homeOf(kind)) : undefined));
  }, []);
  return null;
}
