import type { Metadata } from "next";
import { SignUpForm } from "@/components/auth/forms";

export const metadata: Metadata = { title: "Create your account" };

export default function Page() {
  return <SignUpForm />;
}
