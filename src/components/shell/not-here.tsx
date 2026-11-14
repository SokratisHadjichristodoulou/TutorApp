import Link from "@/components/link";
import { LogoMark } from "@/components/logo";
import { buttonClass } from "@/components/ui/button";

/** Shown for an address that leads nowhere: a mistyped page, or a link the tutor has replaced. */
export function NotHere() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-start justify-center px-6 py-16">
      <LogoMark className="size-8 text-primary" />
      <h1 className="mt-6 text-display font-bold tracking-[-0.015em]">This page isn't here</h1>
      <p className="mt-2 text-lead text-ink-2">
        If a tutor sent you this link, it may have been replaced. Ask them for the current one.
      </p>
      <Link href="/today" className={buttonClass({ variant: "secondary", className: "mt-6" })}>
        Go to TutorApp
      </Link>
    </main>
  );
}
