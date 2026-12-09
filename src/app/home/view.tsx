"use client";

import { LogOut, Search } from "lucide-react";
import Link from "@/components/link";
import { Wordmark } from "@/components/logo";
import { Loaded } from "@/components/shell/loaded";
import { Button, buttonClass } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/layout";
import { signOut } from "@/lib/actions/settings";
import { requireMember } from "@/lib/session";
import { firstName } from "@/lib/share";

/**
 * Home for a parent's or a student's account. Their records still live with each tutor and are
 * reached through the private link each tutor sends; this page is where those links will come
 * together. It reads nothing of any tutor's records.
 */
async function loadHome() {
  const member = await requireMember();
  const parent = member.kind === "parent";
  return (
    <>
      <header className="pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex min-h-14 max-w-2xl items-center justify-between gap-4 px-4 pt-2 sm:px-6 sm:pt-4">
          <Wordmark className="text-lead" />
          <div className="flex min-w-0 items-center gap-1">
            <span className="hidden truncate text-meta text-ink-2 sm:block">{member.email}</span>
            <Button variant="ghost" size="sm" icon={<LogOut className="size-4" aria-hidden="true" />} onClick={() => signOut()}>
              Sign out
            </Button>
          </div>
        </div>
      </header>
      <main className="mx-auto flex max-w-2xl flex-col gap-6 px-4 pt-6 pb-[calc(2.5rem+env(safe-area-inset-bottom))] sm:px-6">
        <div>
          <h1 dir="auto" className="text-display font-bold">
            Hello, {firstName(member.name) || member.name}
          </h1>
          <p className="mt-1 text-lead text-ink-2">
            {parent ? "Your children's lessons, from every tutor, in one place." : "Your lessons, from every tutor, in one place."}
          </p>
        </div>

        <section aria-labelledby="links-heading" className="card px-5 py-5">
          <h2 id="links-heading" className="text-lead font-bold">
            Your tutors&apos; pages
          </h2>
          <p className="mt-1 max-w-[60ch] text-ink-2">
            {parent
              ? "Each tutor sends you a private link to your children's lessons, homework and what you owe. Soon you can add those links here and see every tutor on this page. Until then, keep using the links: they work as before."
              : "Each tutor sends you a private link to your lessons, homework and materials. Soon you can add those links here and see every tutor on this page. Until then, keep using the links: they work as before."}
          </p>
        </section>

        <section aria-labelledby="find-heading" className="card flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-5 py-5">
          <div className="min-w-0 max-w-[46ch]">
            <h2 id="find-heading" className="text-lead font-bold">
              Looking for a tutor?
            </h2>
            <p className="mt-1 text-ink-2">Search tutors by subject, level or course, and write to the one that fits.</p>
          </div>
          <Link href="/find" className={buttonClass({ variant: "secondary" })}>
            <Search className="size-4" aria-hidden="true" />
            Find a tutor
          </Link>
        </section>
      </main>
    </>
  );
}

function HomeSkeleton() {
  return (
    <div role="status" aria-label="Loading" className="mx-auto flex max-w-2xl flex-col gap-6 px-4 pt-20 sm:px-6">
      <Skeleton className="h-8 w-56" />
      <Skeleton className="h-32 w-full" />
      <Skeleton className="h-24 w-full" />
    </div>
  );
}

export default function HomeView() {
  return <Loaded load={loadHome} fallback={<HomeSkeleton />} />;
}
