import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/components/auth/forms";
import { SignedInGoesHome } from "@/components/auth/signed-in";

export const metadata: Metadata = { title: "Reset your password" };

export default function Page() {
  return (
    <>
      <SignedInGoesHome />
      <ForgotPasswordForm />
    </>
  );
}
