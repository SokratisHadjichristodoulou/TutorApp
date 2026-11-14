import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/components/auth/forms";
import { SignedInGoesToToday } from "@/components/auth/signed-in";

export const metadata: Metadata = { title: "Reset your password" };

export default function Page() {
  return (
    <>
      <SignedInGoesToToday />
      <ForgotPasswordForm />
    </>
  );
}
