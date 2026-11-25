import Link from "@/components/link";
import { LogoMark } from "@/components/logo";
import { buttonClass } from "@/components/ui/button";

/** Shown at /t/<name> when no listed profile has that address: never published, or taken down. */
export function NotListed() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-start justify-center px-6 py-16">
      <LogoMark className="size-8 text-primary" />
      <h1 className="mt-6 text-display font-bold tracking-[-0.015em]">This tutor isn't listed</h1>
      <p className="mt-2 text-lead text-ink-2">
        The page may have been taken down, or the address may be mistyped. You can search for
        another tutor.
      </p>
      <Link href="/find" className={buttonClass({ className: "mt-6" })}>
        Find a tutor
      </Link>
    </main>
  );
}
