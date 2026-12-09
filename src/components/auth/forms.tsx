"use client";

import Link from "@/components/link";
import { useSearchParams } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/dialog";
import { Field, Input } from "@/components/ui/field";
import clsx from "clsx";
import { ACCOUNT_KINDS, inviteNext, readKind, type AccountKind } from "@/lib/accounts";
import { requestPasswordReset, setNewPassword, signIn, signUp } from "@/lib/actions/auth";

/** Shown after we send an email with a link in it. */
function CheckEmail({ email, children }: { email: string; children: React.ReactNode }) {
  return (
    <>
      <h1 className="text-display font-bold">Check your email</h1>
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

/** The address of the other auth form, carrying a tutor's invite along. */
function withInvite(path: string, invite: { path: string; kind: string } | null): string {
  return invite ? `${path}?as=${invite.kind}&next=${encodeURIComponent(invite.path)}` : path;
}

export function SignInForm() {
  const params = useSearchParams();
  const linkFailed = params.get("error") === "link";
  // Came from a tutor's invite: it is added to the account once signed in.
  const invite = inviteNext(params.get("next"));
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
      <h1 className="text-display font-bold">Sign in</h1>
      <p className="mt-1 text-ink-2">
        {invite
          ? `With the ${invite.kind} account you already use: this tutor joins your others on your home page.`
          : "Pick up where you left off."}
      </p>
      <form onSubmit={onSubmit} className="mt-7 flex flex-col gap-4">
        <FormError message={error} />
        {invite ? <input type="hidden" name="next" value={invite.path} /> : null}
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
        <Link href={withInvite("/auth/sign-up", invite)} className="font-semibold text-primary underline">
          Create an account
        </Link>
      </p>
    </>
  );
}

/** Tutor, parent or student: three large choices, each saying what the account is for. */
function KindChoice({ value, onChange }: { value: AccountKind; onChange: (kind: AccountKind) => void }) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1.5 text-meta font-semibold text-ink">Who is this account for?</legend>
      {ACCOUNT_KINDS.map((option) => (
        <label
          key={option.kind}
          className={clsx(
            "flex cursor-pointer items-start gap-3 rounded-control border px-3.5 py-3 transition-[border-color,background-color] duration-150 ease-out has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus",
            value === option.kind ? "border-primary bg-done-soft" : "border-line-strong hover:bg-sunken",
          )}
        >
          <input
            type="radio"
            name="kind"
            value={option.kind}
            checked={value === option.kind}
            onChange={() => onChange(option.kind)}
            className="mt-1 size-4 shrink-0 cursor-pointer accent-primary"
          />
          <span className="min-w-0">
            <span className="block font-semibold">{option.label}</span>
            <span className="block text-meta text-ink-2">{option.hint}</span>
          </span>
        </label>
      ))}
    </fieldset>
  );
}

export function SignUpForm() {
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const params = useSearchParams();
  // From a tutor's invite, the invite decides: a student link makes a student account, a parent
  // link a parent's. Otherwise /auth/sign-up?as=parent starts on the parent's choice.
  const invite = inviteNext(params.get("next"));
  const [chosen, setKind] = useState<AccountKind>(() => readKind(params.get("as")));
  const kind = invite?.kind ?? chosen;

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
    return (
      <CheckEmail email={sentTo}>
        {kind === "tutor"
          ? "Open it to confirm your address and finish setting up."
          : "Open it to confirm your address and sign in."}
      </CheckEmail>
    );
  }

  return (
    <>
      <h1 className="text-display font-bold">{invite ? `Create your ${invite.kind} account` : "Create your account"}</h1>
      <p className="mt-1 text-ink-2">
        {invite
          ? invite.kind === "student"
            ? "Your tutor invited you. Your lessons, homework and materials from every tutor, in one place."
            : "Your tutor invited you. Your children's lessons and payments from every tutor, in one place."
          : kind === "tutor"
            ? "Free while you set up."
            : "Free. Your tutors' invites all gather on one home page."}
      </p>
      <form onSubmit={onSubmit} className="mt-7 flex flex-col gap-4">
        <FormError message={error} />
        {invite ? (
          <>
            <input type="hidden" name="kind" value={invite.kind} />
            <input type="hidden" name="next" value={invite.path} />
          </>
        ) : (
          <KindChoice value={kind} onChange={setKind} />
        )}
        <Field label="Your name" htmlFor="name" hint={kind === "tutor" ? "Families will see this name." : undefined}>
          <Input id="name" name="name" autoComplete="name" required maxLength={80} />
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
        <Link href={withInvite("/auth/sign-in", invite)} className="font-semibold text-primary underline">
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
      <h1 className="text-display font-bold">Reset your password</h1>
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
      <h1 className="text-display font-bold">Choose a new password</h1>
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
