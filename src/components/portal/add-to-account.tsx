"use client";

import { Check, Plus } from "lucide-react";
import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import Link from "@/components/link";
import { Button } from "@/components/ui/button";
import { claimParentPage, claimStudentPage, hasParentPage, hasStudentPage } from "@/lib/actions/accounts";
import { accountKind } from "@/lib/session";

type State = "signed-out" | "other" | "add" | "added";

/**
 * Which page this is: a parent page (/p/<link>, known to an account by the tutor's parent record)
 * or a student page (/s/<link>). Each is added by its own kind of account.
 */
export type PageOnAccount = { kind: "parent"; token: string; parentId: string } | { kind: "student"; token: string };

const isOnAccount = (page: PageOnAccount) =>
  page.kind === "parent" ? hasParentPage(page.parentId, page.token) : hasStudentPage(page.token);

/** What this visitor's account makes of the page: nothing to show, a button, or "on your account". */
function useAccountState(page: PageOnAccount | null): [State | null, (next: State) => void] {
  const [state, setState] = useState<State | null>(null);
  const kind = page?.kind;
  const token = page?.token;
  const parentId = page?.kind === "parent" ? page.parentId : undefined;
  useEffect(() => {
    let live = true;
    void accountKind().then(async (account) => {
      const next: State =
        account === null
          ? "signed-out"
          : !kind || !token || account !== kind
            ? "other"
            : (await isOnAccount(kind === "parent" ? { kind, token, parentId: parentId ?? "" } : { kind, token }))
              ? "added"
              : "add";
      if (live) setState(next);
    });
    return () => {
      live = false;
    };
  }, [kind, token, parentId]);
  return [state, setState];
}

/**
 * On a parent or student page, for a signed-in parent or student: keep this tutor's page on their
 * account, next to their other tutors'. Holding the link is the proof the tutor sent it.
 */
export function AddToAccount({ page, tutorFirst }: { page: PageOnAccount; tutorFirst: string }) {
  const [state, setState] = useAccountState(page);
  const [pending, startTransition] = useTransition();
  if (state === "add") {
    return (
      <section aria-label="Your account" className="card flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-4 sm:px-5">
        <p className="min-w-0 max-w-[46ch] text-ink-2">
          Keep {tutorFirst}&apos;s page on your account, with your other tutors&apos;, on one home page.
        </p>
        <Button
          icon={<Plus className="size-4" aria-hidden="true" />}
          loading={pending}
          onClick={() =>
            startTransition(async () => {
              const result = await (page.kind === "parent" ? claimParentPage(page.token) : claimStudentPage(page.token));
              if (!result.ok) return void toast.error(result.error);
              setState("added");
              toast.success(`${tutorFirst}'s page is on your account`);
            })
          }
        >
          Add to my account
        </Button>
      </section>
    );
  }
  if (state === "added") {
    return (
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 px-1 text-ink-2">
        <Check className="size-4 text-done" aria-hidden="true" />
        On your account.
        <Link href="/home" className="font-semibold text-primary underline">
          Open your home page
        </Link>
      </p>
    );
  }
  return null;
}

/** At the foot of a parent or student page, for someone signed out: an account gathers every tutor's page. */
export function AccountInvite({ kind, className }: { kind: "parent" | "student"; className?: string }) {
  const [state] = useAccountState(null);
  if (state !== "signed-out") return null;
  return (
    <p className={className}>
      Have more than one tutor?{" "}
      <Link href={`/auth/sign-up?as=${kind}`} className="underline">
        A free {kind} account
      </Link>{" "}
      keeps all their pages in one place.{" "}
      <Link href="/auth/sign-in" className="underline">
        Sign in
      </Link>
    </p>
  );
}
