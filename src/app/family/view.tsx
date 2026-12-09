"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import Link from "@/components/link";
import { Frame, InviteProblem, WrongAccount } from "@/components/portal/invite";
import { Loaded } from "@/components/shell/loaded";
import { NotHere } from "@/components/shell/not-here";
import { Button, buttonClass } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/layout";
import { acceptFamily, readFamilyInvite } from "@/lib/actions/family";
import { tokenFromPath } from "@/lib/data/portal";
import { redirect } from "@/lib/live";
import { accountKind } from "@/lib/session";
import { firstName } from "@/lib/share";

/**
 * A student's invite to their parent. Signed out, it asks for a parent's account (with the address
 * the student invited); signed in to that account, it says who sent it and asks the parent to
 * accept, deliberately. Nothing of the child's shows here: once accepted, it is on the parent's home.
 */
async function loadInvite(_query: URLSearchParams, pathname: string) {
  const token = tokenFromPath(pathname);
  const invite = await readFamilyInvite(token);
  if ("problem" in invite) {
    if (invite.problem === "missing") return <NotHere />;
    if (invite.problem === "signed-out") return <FamilyGate token={token} />;
    if (invite.problem === "wrong-kind") return <WrongAccount kind="parent" account={await accountKind()} />;
    return <InviteProblem message={invite.problem} />;
  }
  if (invite.accepted) return redirect("/home");
  return <AcceptFamily token={token} studentName={invite.studentName} />;
}

function FamilyGate({ token }: { token: string }) {
  const next = encodeURIComponent(`/family/${token}`);
  return (
    <Frame>
      <h1 className="text-display font-bold">Your child invited you</h1>
      <p className="mt-2 text-lead text-ink-2">
        They want you to see their lessons from every tutor. Create a free parent account with the email address they
        sent this to, or sign in with it.
      </p>
      <div className="mt-8 flex flex-col gap-2.5">
        <Link href={`/auth/sign-up?as=parent&next=${next}`} className={buttonClass({ size: "lg", className: "w-full" })}>
          Create a parent account
        </Link>
        <Link href={`/auth/sign-in?next=${next}`} className={buttonClass({ variant: "secondary", size: "lg", className: "w-full" })}>
          Sign in
        </Link>
      </div>
    </Frame>
  );
}

function AcceptFamily({ token, studentName }: { token: string; studentName: string }) {
  const [pending, startTransition] = useTransition();
  const first = firstName(studentName) || studentName || "Your child";
  return (
    <Frame>
      <h1 dir="auto" className="text-display font-bold">
        {studentName || "Your child"} invited you
      </h1>
      <p className="mt-2 text-lead text-ink-2">
        Accept to see {first}&apos;s lessons from every tutor: when, who with, what they cost and whether they are paid.
        You can&apos;t change anything, and {first} can remove you at any time.
      </p>
      <div className="mt-8 flex flex-col gap-2.5">
        <Button
          size="lg"
          className="w-full"
          loading={pending}
          onClick={() =>
            startTransition(async () => {
              const result = await acceptFamily(token);
              if (!result.ok) return void toast.error(result.error);
              await redirect("/home");
            })
          }
        >
          Accept
        </Button>
        <Link href="/home" className={buttonClass({ variant: "ghost", size: "lg", className: "w-full" })}>
          Not now
        </Link>
      </div>
    </Frame>
  );
}

export default function FamilyInviteView() {
  return (
    <Loaded
      load={loadInvite}
      fallback={
        <div role="status" aria-label="Loading" className="mx-auto max-w-md px-5 pt-24">
          <Skeleton className="h-10 w-64" />
          <Skeleton className="mt-4 h-20 w-full" />
        </div>
      }
    />
  );
}
