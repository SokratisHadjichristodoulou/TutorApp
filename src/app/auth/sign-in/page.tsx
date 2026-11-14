import type { Metadata } from "next";
import { Suspense } from "react";
import { SignInForm } from "@/components/auth/forms";
import { SignedInGoesToToday } from "@/components/auth/signed-in";

export const metadata: Metadata = { title: "Sign in" };

export default function Page() {
  // The form reads ?error= from the address, which needs a boundary when prerendered.
  return (
    <Suspense>
      <SignedInGoesToToday />
      <SignInForm />
    </Suspense>
  );
}
