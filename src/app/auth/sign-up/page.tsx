import type { Metadata } from "next";
import { Suspense } from "react";
import { SignUpForm } from "@/components/auth/forms";
import { SignedInGoesHome } from "@/components/auth/signed-in";

export const metadata: Metadata = { title: "Create your account" };

export default function Page() {
  // The form reads ?as= from the address, which needs a boundary when prerendered.
  return (
    <Suspense>
      <SignedInGoesHome />
      <SignUpForm />
    </Suspense>
  );
}
