"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState, type ReactNode } from "react";
import { onRefresh } from "@/lib/live";

/**
 * A page that loads its own data in the browser.
 *
 * Pages are static files: Cloudflare serves them without running any code, which is what keeps
 * the site inside the free plan's CPU limit. So a page is written as one async function that
 * reads from Supabase and returns what to show, and this component runs it: on arrival, after
 * every change (`refresh()`), and when the address changes. Until the first answer the fallback
 * shows; after that the last answer stays on screen while a newer one loads.
 */
export type PageLoader = (query: URLSearchParams, pathname: string) => Promise<ReactNode>;

// What each address last showed, so coming back to a page is instant while it re-reads.
const seen = new Map<string, ReactNode>();

function Runner({ load, fallback }: { load: PageLoader; fallback: ReactNode }) {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const address = `${pathname}?${search}`;
  const [shown, setShown] = useState<{ address: string; node: ReactNode } | null>(null);
  const [failure, setFailure] = useState<unknown>(null);

  useEffect(() => {
    let live = true;
    let latest = 0;
    const run = () => {
      const mine = ++latest;
      load(new URLSearchParams(search), pathname).then(
        (node) => {
          if (!live || mine !== latest) return;
          seen.set(address, node);
          setShown({ address, node });
        },
        (error) => {
          if (live && mine === latest) setFailure(error);
        },
      );
    };
    run();
    const stop = onRefresh(run);
    return () => {
      live = false;
      stop();
    };
  }, [load, pathname, search, address]);

  // Handed to the nearest error page (src/app/error.tsx), which offers to try again.
  if (failure) throw failure;
  if (shown?.address === address) return shown.node;
  return seen.get(address) ?? shown?.node ?? fallback;
}

export function Loaded({ load, fallback }: { load: PageLoader; fallback: ReactNode }) {
  return (
    <Suspense fallback={fallback}>
      <Runner load={load} fallback={fallback} />
    </Suspense>
  );
}
