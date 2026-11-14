"use client";

import Link from "@/components/link";
import { useSearchParams } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/dialog";
import { Field, Input } from "@/components/ui/field";
import { requestPasswordReset, setNewPassword, signIn, signUp } from "@/lib/actions/auth";

/** Shown after we send an email with a link in it. */
function CheckEmail({ email, children }: { email: string; children: React.ReactNode }) {
  return (
    <>
      <h1 className="text-display font-bold tracking-[-0.015em]">Check your email</h1>
      <p className="mt-2 text-ink-2">
        We sent a link to <span className="font-semibold break-all text-ink">{email}</span>.{" "}
        {children}
      </p>
      <p className="mt-2 text-ink-2">
        It can take a minute and may land in spam. Open it on this device, in this browser.
      </p>
      <p className="mt-8 text-ink-2">
        <Link href="/auth/sign-in" className="font-semibold text-primary underline">
          Back to sign in
        </Link>
      </p>
    </>
  );
}

export function SignInForm() {
  const linkFailed = useSearchParams().get("error") === "link";
  const [error, setError] = useState<string | null>(
    linkFailed ? "That link has expired or was already used. Sign in, or ask for a new one." : null,
  );
  const [pending, startTransition] = useTransition();

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setError(null);
    startTransition(async () => {
      const result = await signIn(form);
      if (result && !result.ok) setError(result.error);
    });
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
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    if (String(form.get("password")).length < 8) {
      setError("Choose a password with at least 8 characters.");
      return;
    }
    setError(null);
    startTransition(async () => {
      const result = await signUp(form);
      if (!result) return;
      if (!result.ok) setError(result.error);
      else if (result.data.confirmEmail) setSentTo(String(form.get("email")).trim());
    });
  }

  if (sentTo) {
    return <CheckEmail email={sentTo}>Open it to confirm your address and finish setting up.</CheckEmail>;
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
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setError(null);
    startTransition(async () => {
      const result = await requestPasswordReset(form);
      if (!result.ok) setError(result.error);
      else setSentTo(String(form.get("email")).trim());
    });
  }

  if (sentTo) {
    return (
      <CheckEmail email={sentTo}>
        If that address has an account, the link lets you choose a new password.
      </CheckEmail>
    );
  }

  return (
    <>
      <h1 className="text-display font-bold tracking-[-0.015em]">Reset your password</h1>
      <p className="mt-1 text-ink-2">We'll email you a link to set a new one.</p>
      <form onSubmit={onSubmit} className="mt-7 flex flex-col gap-4">
        <FormError message={error} />
        <Field label="Email" htmlFor="email">
          <Input id="email" name="email" type="email" autoComplete="email" inputMode="email" required autoFocus />
        </Field>
        <Button type="submit" size="lg" loading={pending} className="mt-1 w-full">
          Email me a link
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

export function NewPasswordForm() {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    if (String(form.get("password")).length < 8) {
      setError("Choose a password with at least 8 characters.");
      return;
    }
    setError(null);
    startTransition(async () => {
      const result = await setNewPassword(form);
      if (result && !result.ok) setError(result.error);
    });
  }

  return (
    <>
      <h1 className="text-display font-bold tracking-[-0.015em]">Choose a new password</h1>
      <p className="mt-1 text-ink-2">You'll use it the next time you sign in.</p>
      <form onSubmit={onSubmit} className="mt-7 flex flex-col gap-4">
        <FormError message={error} />
        <Field label="New password" htmlFor="password" hint="At least 8 characters.">
          <Input id="password" name="password" type="password" autoComplete="new-password" required minLength={8} autoFocus />
        </Field>
        <Button type="submit" size="lg" loading={pending} className="mt-1 w-full">
          Save password
        </Button>
      </form>
    </>
  );
}
