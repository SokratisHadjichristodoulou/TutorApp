"use client";

import { useEffect } from "react";
import { redirect } from "@/lib/live";
import { getUser } from "@/lib/session";

/** A tutor who is already signed in has no use for the sign-in form: send them to Today. */
export function SignedInGoesToToday() {
  useEffect(() => {
    void getUser().then((user) => (user ? redirect("/today") : undefined));
  }, []);
  return null;
}
