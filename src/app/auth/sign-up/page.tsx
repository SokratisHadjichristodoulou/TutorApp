import type { Metadata } from "next";
import { SignUpForm } from "@/components/auth/forms";
import { SignedInGoesToToday } from "@/components/auth/signed-in";

export const metadata: Metadata = { title: "Create your account" };

export default function Page() {
  return (
    <>
      <SignedInGoesToToday />
      <SignUpForm />
    </>
  );
}
