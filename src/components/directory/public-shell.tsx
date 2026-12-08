import type { ReactNode } from "react";
import Link from "@/components/link";
import { Wordmark } from "@/components/logo";

/**
 * The frame of the pages anyone can open (/find, /t/<name>, /privacy): the wordmark on the light
 * ground, one column 672px wide at most, and a short foot. Like the student and parent pages,
 * with no account.
 */
export function PublicHeader({ children }: { children?: ReactNode }) {
  return (
    <header className="pt-[env(safe-area-inset-top)] text-ink">
      <div className="mx-auto max-w-2xl px-4 pt-2 pb-1 sm:px-6 sm:pt-4">
        <div className="flex min-h-14 items-center justify-between gap-4">
          <Link href="/find" className="rounded-control">
            <Wordmark className="text-lead" />
          </Link>
          <Link
            href="/auth/sign-in"
            className="rounded-control py-3 font-semibold text-ink-2 transition-[color] duration-150 ease-out hover:text-ink"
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
  return <main className="mx-auto flex max-w-2xl flex-col gap-6 px-4 pt-6 pb-8 sm:px-6">{children}</main>;
}

export function PublicFooter() {
  const link = "rounded-control py-2 font-semibold text-ink-2 underline-offset-4 hover:text-ink hover:underline";
  return (
    <footer className="mx-auto max-w-2xl px-4 pt-4 pb-[calc(2.5rem+env(safe-area-inset-bottom))] sm:px-6">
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
