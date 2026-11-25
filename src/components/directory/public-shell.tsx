import type { ReactNode } from "react";
import Link from "@/components/link";
import { Wordmark } from "@/components/logo";

/**
 * The frame of the pages anyone can open (/find, /t/<name>, /privacy): the green bar, one
 * column 672px wide at most, and a short foot. Like the student and parent pages, with no account.
 */
export function PublicHeader({ children }: { children?: ReactNode }) {
  return (
    <header className="bg-rail pt-[env(safe-area-inset-top)] text-rail-ink">
      <div className="mx-auto max-w-2xl px-4 pt-4 pb-7 sm:px-6">
        <div className="flex min-h-11 items-center justify-between gap-4">
          <Link href="/find" className="rounded-control focus-visible:outline-rail-ink">
            <Wordmark className="text-lead" />
          </Link>
          <Link
            href="/auth/sign-in"
            className="rounded-control py-2 font-semibold text-rail-ink-2 hover:text-rail-ink focus-visible:outline-rail-ink"
          >
            For tutors
          </Link>
        </div>
        {children}
      </div>
    </header>
  );
}

export function PublicMain({ children }: { children: ReactNode }) {
  return <main className="mx-auto flex max-w-2xl flex-col gap-5 px-4 py-6 sm:px-6">{children}</main>;
}

export function PublicFooter() {
  const link = "rounded-control py-2 font-semibold text-ink-2 underline-offset-4 hover:text-ink hover:underline";
  return (
    <footer className="mx-auto max-w-2xl px-4 pt-2 pb-[calc(2.5rem+env(safe-area-inset-bottom))] sm:px-6">
      <nav aria-label="About this site" className="flex flex-wrap gap-x-6 gap-y-1 border-t border-line pt-4">
        <Link href="/find" className={link}>
          Find a tutor
        </Link>
        <Link href="/privacy" className={link}>
          Privacy
        </Link>
        <Link href="/auth/sign-up" className={link}>
          Are you a tutor? List your courses
        </Link>
      </nav>
    </footer>
  );
}
