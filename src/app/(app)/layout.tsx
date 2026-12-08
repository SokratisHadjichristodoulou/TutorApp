import Link from "@/components/link";
import { Suspense } from "react";
import { Wordmark } from "@/components/logo";
import { Account } from "@/components/shell/account";
import { RailNav, TabBar } from "@/components/shell/nav";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="min-h-dvh lg:pl-58">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-control focus:bg-surface focus:px-4 focus:py-2 focus:font-semibold focus:shadow-pop"
      >
        Skip to content
      </a>

      <aside className="fixed inset-y-0 left-0 z-30 hidden w-58 flex-col bg-rail text-rail-ink lg:flex">
        <Link href="/today" className="mx-3 mt-5 mb-6 flex h-10 items-center rounded-control px-2.5">
          <Wordmark className="text-lead" />
        </Link>
        <Suspense>
          <RailNav />
        </Suspense>
        <div className="mt-auto p-3">
          <Account />
        </div>
      </aside>

      {/* Frosted: the page scrolls under the bar, so it needs no border of its own. */}
      <header className="glass sticky top-0 z-30 pt-[env(safe-area-inset-top)] text-ink shadow-[0_0.5px_0_oklch(0.23_0.025_165/0.08)] lg:hidden">
        {/* Held sideways, a phone's notch sits at one side: keep the bar's contents clear of it. */}
        <div className="flex h-14 items-center justify-between pr-[max(0.5rem,env(safe-area-inset-right))] pl-[max(1rem,env(safe-area-inset-left))]">
          <Link href="/today" className="rounded-control">
            <Wordmark className="text-lead" />
          </Link>
          <Account compact />
        </div>
      </header>

      <main
        id="main"
        className="mx-auto w-full max-w-[72rem] pt-6 pr-[max(1rem,env(safe-area-inset-right))] pb-[calc(7rem+env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))] sm:pr-[max(1.5rem,env(safe-area-inset-right))] sm:pl-[max(1.5rem,env(safe-area-inset-left))] lg:px-14 lg:pt-12 lg:pb-16"
      >
        {children}
      </main>

      <Suspense>
        <TabBar />
      </Suspense>
    </div>
  );
}
