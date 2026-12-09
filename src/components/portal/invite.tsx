"use client";

import { Home } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import Link from "@/components/link";
import { LogoMark } from "@/components/logo";
import { NotHere } from "@/components/shell/not-here";
import { Button, buttonClass } from "@/components/ui/button";
import { claimParentPage, claimStudentPage } from "@/lib/actions/accounts";
import type { LinkProblem } from "@/lib/data/portal";
import { redirect } from "@/lib/live";
import { accountKind, currentMember } from "@/lib/session";
import { createClient } from "@/lib/supabase/browser";

type Kind = "student" | "parent";

/**
 * Opens a student or parent link. A link is an invite: signed out, it asks for an account (made
 * for the kind the link is for); signed in to the right kind of account, it is added to that
 * account and they go on to their home; anything else says plainly why it can't open.
 */
export async function openInvite<T>(
  kind: Kind,
  token: string,
  read: () => Promise<T | LinkProblem>,
): Promise<{ page: T } | { screen: ReactNode }> {
  const first = await read();
  if (typeof first !== "string") return { page: first };
  if (first === "missing") return { screen: <NotHere /> };
  if (first === "signed-out") return { screen: <InviteGate kind={kind} token={token} /> };

  // Signed in, and not on this account yet: add it, if the account is the kind the link is for.
  const account = await accountKind();
  if (account !== kind) return { screen: <WrongAccount kind={kind} account={account} /> };
  const claimed = await (kind === "student" ? claimStudentPage(token) : claimParentPage(token));
  if (!claimed.ok) return { screen: <InviteProblem message={claimed.error} /> };
  // New on the account: on to its home, where this tutor now sits with the others.
  return redirect("/home");
}

export function Frame({ children }: { children: ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-5 pt-[calc(1.5rem+env(safe-area-inset-top))] pb-10">
      <p className="flex min-h-14 items-center gap-2 font-semibold text-ink-2">
        <LogoMark className="size-6 shrink-0 text-primary" />
        TutorApp
      </p>
      <div className="mt-10">{children}</div>
    </main>
  );
}

/** Signed out: the invite. Nothing of the family's is shown until they sign in. */
export function InviteGate({ kind, token }: { kind: Kind; token: string }) {
  const next = encodeURIComponent(`/${kind === "student" ? "s" : "p"}/${token}`);
  return (
    <Frame>
      <h1 className="text-display font-bold">Your tutor invited you</h1>
      <p className="mt-2 text-lead text-ink-2">
        {kind === "student"
          ? "Create a free student account to see your lessons, homework and materials, and to send your work in."
          : "Create a free parent account to see your children's lessons, homework and what you owe."}
      </p>
      <div className="mt-8 flex flex-col gap-2.5">
        <Link href={`/auth/sign-up?as=${kind}&next=${next}`} className={buttonClass({ size: "lg", className: "w-full" })}>
          Create a {kind} account
        </Link>
        <Link href={`/auth/sign-in?next=${next}`} className={buttonClass({ variant: "secondary", size: "lg", className: "w-full" })}>
          Sign in
        </Link>
      </div>
      <p className="mt-6 text-ink-2">
        Already have a {kind} account from another tutor? Sign in with it: this tutor joins the others on your home
        page.
      </p>
    </Frame>
  );
}

/** Signed in, but not to the kind of account this invite is for. */
export function WrongAccount({ kind, account }: { kind: Kind; account: string | null }) {
  const [pending, setPending] = useState(false);
  return (
    <Frame>
      <h1 className="text-display font-bold">This invite is for a {kind} account</h1>
      <p className="mt-2 text-lead text-ink-2">
        You are signed in to a {account ?? "different"} account. Sign out, then sign in or sign up as a {kind} to open
        it.
      </p>
      <div className="mt-8 flex flex-col gap-2.5">
        <Button
          size="lg"
          className="w-full"
          loading={pending}
          onClick={async () => {
            setPending(true);
            await createClient().auth.signOut();
            // The same invite, now signed out: it asks for the right account.
            window.location.reload();
          }}
        >
          Sign out
        </Button>
      </div>
    </Frame>
  );
}

/** The invite could not be added: already on another account, too many tutors, or no longer active. */
export function InviteProblem({ message }: { message: string }) {
  return (
    <Frame>
      <h1 className="text-display font-bold">This invite can&apos;t be opened</h1>
      <p className="mt-2 text-lead text-ink-2">{message}</p>
      <div className="mt-8">
        <Link href="/home" className={buttonClass({ variant: "secondary", size: "lg", className: "w-full" })}>
          <Home className="size-5" aria-hidden="true" />
          Your home page
        </Link>
      </div>
    </Frame>
  );
}

/** On a family page, for the parent or student whose page it is: the way back to all their tutors. */
export function BackHome() {
  const [member, setMember] = useState(false);
  useEffect(() => {
    let live = true;
    void currentMember().then((found) => {
      if (live) setMember(found !== null);
    });
    return () => {
      live = false;
    };
  }, []);
  if (!member) return null;
  return (
    <Link href="/home" className="inline-flex items-center gap-1.5 font-semibold text-primary">
      <Home className="size-4" aria-hidden="true" />
      All your tutors
    </Link>
  );
}
