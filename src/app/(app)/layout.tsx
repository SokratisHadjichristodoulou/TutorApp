import Link from "next/link";
import { Suspense } from "react";
import { Wordmark } from "@/components/logo";
import { AccountMenu, RailNav, TabBar } from "@/components/shell/nav";
import { requireTutor } from "@/lib/session";

async function Account({ compact }: { compact?: boolean }) {
  const tutor = await requireTutor();
  return <AccountMenu name={tutor.name} email={tutor.email} compact={compact} />;
}

function AccountFallback({ compact }: { compact?: boolean }) {
  return (
    <div className={compact ? "flex size-11 items-center justify-center" : "flex items-center gap-3 p-2"}>
      <span className="size-9 rounded-full bg-rail-active" />
    </div>
  );
}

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
        <Link
          href="/today"
          className="mx-3 mt-5 mb-7 flex h-10 items-center rounded-control px-3 focus-visible:outline-rail-ink"
        >
          <Wordmark className="text-lead" />
        </Link>
        <Suspense>
          <RailNav />
        </Suspense>
        <div className="mt-auto p-3">
          <Suspense fallback={<AccountFallback />}>
            <Account />
          </Suspense>
        </div>
      </aside>

      <header className="sticky top-0 z-30 bg-rail pt-[env(safe-area-inset-top)] text-rail-ink lg:hidden">
        <div className="flex h-14 items-center justify-between pr-2 pl-4">
          <Link href="/today" className="rounded-control focus-visible:outline-rail-ink">
            <Wordmark className="text-lead" />
          </Link>
          <Suspense fallback={<AccountFallback compact />}>
            <Account compact />
          </Suspense>
        </div>
      </header>

      <main
        id="main"
        className="mx-auto w-full max-w-[72rem] px-4 pt-6 pb-28 sm:px-6 lg:px-10 lg:pt-10 lg:pb-16"
      >
        {children}
      </main>

      <Suspense>
        <TabBar />
      </Suspense>
    </div>
  );
}
