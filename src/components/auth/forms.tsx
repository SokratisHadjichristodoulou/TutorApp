"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/dialog";
import { Field, Input } from "@/components/ui/field";
import { authClient, authErrorMessage } from "@/lib/auth/client";

function GoogleIcon() {
  return (
    <svg viewBox="0 0 18 18" aria-hidden="true" className="size-[18px]">
      <path fill="#4285F4" d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92c1.7-1.57 2.68-3.88 2.68-6.62z" />
      <path fill="#34A853" d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.8.54-1.84.86-3.04.86-2.34 0-4.32-1.58-5.03-3.7H.96v2.33A9 9 0 0 0 9 18z" />
      <path fill="#FBBC05" d="M3.97 10.72a5.4 5.4 0 0 1 0-3.44V4.95H.96a9 9 0 0 0 0 8.1l3.01-2.33z" />
      <path fill="#EA4335" d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.59C13.46.89 11.43 0 9 0A9 9 0 0 0 .96 4.95l3.01 2.33C4.68 5.16 6.66 3.58 9 3.58z" />
    </svg>
  );
}

function GoogleButton({ label }: { label: string }) {
  const [pending, setPending] = useState(false);
  return (
    <Button
      variant="secondary"
      className="w-full"
      loading={pending}
      icon={<GoogleIcon />}
      onClick={async () => {
        setPending(true);
        try {
          await authClient.signIn.social({
            provider: "google",
            callbackURL: `${window.location.origin}/today`,
          });
        } catch (error) {
          toast.error(authErrorMessage(error, "Google sign-in didn't start. Try again."));
          setPending(false);
        }
      }}
    >
      {label}
    </Button>
  );
}

function Divider() {
  return (
    <div className="my-5 flex items-center gap-3 text-meta text-ink-3" role="separator">
      <span className="h-px flex-1 bg-line" />
      or
      <span className="h-px flex-1 bg-line" />
    </div>
  );
}

export function SignInForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    setError(null);
    try {
      const { error: failure } = await authClient.signIn.email({
        email: String(form.get("email")).trim(),
        password: String(form.get("password")),
      });
      if (failure) throw failure;
      router.replace("/today");
      router.refresh();
    } catch (failure) {
      setError(authErrorMessage(failure, "We couldn't sign you in. Try again."));
      setPending(false);
    }
  }

  return (
    <>
      <h1 className="text-display font-bold tracking-[-0.015em]">Sign in</h1>
      <p className="mt-1 text-ink-2">Pick up where you left off.</p>
      <form onSubmit={onSubmit} className="mt-7 flex flex-col gap-4">
        <FormError message={error} />
        <Field label="Email" htmlFor="email">
          <Input id="email" name="email" type="email" autoComplete="email" inputMode="email" required autoFocus />
        </Field>
        <Field label="Password" htmlFor="password">
          <Input id="password" name="password" type="password" autoComplete="current-password" required />
        </Field>
        <Button type="submit" size="lg" loading={pending} className="mt-1 w-full">
          Sign in
        </Button>
      </form>
      <p className="mt-3 text-center">
        <Link href="/auth/forgot-password" className="text-ink-2 underline hover:text-ink">
          Forgot your password?
        </Link>
      </p>
      <Divider />
      <GoogleButton label="Continue with Google" />
      <p className="mt-8 text-center text-ink-2">
        New here?{" "}
        <Link href="/auth/sign-up" className="font-semibold text-primary underline">
          Create an account
        </Link>
      </p>
    </>
  );
}

export function SignUpForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const password = String(form.get("password"));
    if (password.length < 8) {
      setError("Choose a password with at least 8 characters.");
      return;
    }
    setPending(true);
    setError(null);
    try {
      const { error: failure } = await authClient.signUp.email({
        name: String(form.get("name")).trim(),
        email: String(form.get("email")).trim(),
        password,
      });
      if (failure) throw failure;
      router.replace("/welcome");
      router.refresh();
    } catch (failure) {
      setError(authErrorMessage(failure, "We couldn't create the account. Try again."));
      setPending(false);
    }
  }

  return (
    <>
      <h1 className="text-display font-bold tracking-[-0.015em]">Create your account</h1>
      <p className="mt-1 text-ink-2">Free while you set up. Families never need an account.</p>
      <form onSubmit={onSubmit} className="mt-7 flex flex-col gap-4">
        <FormError message={error} />
        <Field label="Your name" htmlFor="name" hint="Families will see this name.">
          <Input id="name" name="name" autoComplete="name" required maxLength={80} autoFocus />
        </Field>
        <Field label="Email" htmlFor="email">
          <Input id="email" name="email" type="email" autoComplete="email" inputMode="email" required />
        </Field>
        <Field label="Password" htmlFor="password" hint="At least 8 characters.">
          <Input id="password" name="password" type="password" autoComplete="new-password" required minLength={8} />
        </Field>
        <Button type="submit" size="lg" loading={pending} className="mt-1 w-full">
          Create account
        </Button>
      </form>
      <Divider />
      <GoogleButton label="Sign up with Google" />
      <p className="mt-8 text-center text-ink-2">
        Already have an account?{" "}
        <Link href="/auth/sign-in" className="font-semibold text-primary underline">
          Sign in
        </Link>
      </p>
    </>
  );
}

export function ForgotPasswordForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [step, setStep] = useState<"email" | "code">("email");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function sendCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      const { error: failure } = await authClient.emailOtp.requestPasswordReset({ email: email.trim() });
      if (failure) throw failure;
      setStep("code");
    } catch (failure) {
      setError(authErrorMessage(failure, "We couldn't send the code. Check the address and try again."));
    } finally {
      setPending(false);
    }
  }

  async function reset(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const password = String(form.get("password"));
    if (password.length < 8) {
      setError("Choose a password with at least 8 characters.");
      return;
    }
    setPending(true);
    setError(null);
    try {
      const { error: failure } = await authClient.emailOtp.resetPassword({
        email: email.trim(),
        otp: String(form.get("otp")).replace(/\s/g, ""),
        password,
      });
      if (failure) throw failure;
      toast.success("Password changed. Sign in with the new one.");
      router.replace("/auth/sign-in");
    } catch (failure) {
      setError(authErrorMessage(failure, "That didn't work. Check the code and try again."));
      setPending(false);
    }
  }

  if (step === "code") {
    return (
      <>
        <h1 className="text-display font-bold tracking-[-0.015em]">Check your email</h1>
        <p className="mt-1 text-ink-2">
          If <span className="font-semibold text-ink">{email}</span> has an account, we sent it a
          6-digit code. It can take a minute, and may land in spam.
        </p>
        <form onSubmit={reset} className="mt-7 flex flex-col gap-4">
          <FormError message={error} />
          <Field label="Code from the email" htmlFor="otp">
            <Input
              id="otp"
              name="otp"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9 ]{6,8}"
              required
              autoFocus
              className="font-stamp text-title tracking-[0.3em]"
            />
          </Field>
          <Field label="New password" htmlFor="password" hint="At least 8 characters.">
            <Input id="password" name="password" type="password" autoComplete="new-password" required minLength={8} />
          </Field>
          <Button type="submit" size="lg" loading={pending} className="mt-1 w-full">
            Change password
          </Button>
        </form>
        <p className="mt-4 text-center">
          <button
            type="button"
            className="cursor-pointer text-ink-2 underline hover:text-ink"
            onClick={() => {
              setStep("email");
              setError(null);
            }}
          >
            Use a different email
          </button>
        </p>
      </>
    );
  }

  return (
    <>
      <h1 className="text-display font-bold tracking-[-0.015em]">Reset your password</h1>
      <p className="mt-1 text-ink-2">We'll email you a code to set a new one.</p>
      <form onSubmit={sendCode} className="mt-7 flex flex-col gap-4">
        <FormError message={error} />
        <Field label="Email" htmlFor="email">
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            required
            autoFocus
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </Field>
        <Button type="submit" size="lg" loading={pending} className="mt-1 w-full">
          Email me a code
        </Button>
      </form>
      <p className="mt-8 text-center text-ink-2">
        <Link href="/auth/sign-in" className="font-semibold text-primary underline">
          Back to sign in
        </Link>
      </p>
    </>
  );
}
