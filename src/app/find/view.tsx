"use client";

import { Suspense } from "react";
import { PublicFooter, PublicHeader, PublicMain } from "@/components/directory/public-shell";
import { Results, SearchBox, SearchFilters } from "@/components/directory/search";
import { Loaded } from "@/components/shell/loaded";
import { Skeleton } from "@/components/ui/layout";
import { findTutors, readSearch } from "@/lib/data/find";

/**
 * The search anyone can use, with no account: tutors who published a profile, found by the
 * subject, level or course they teach. The page is a static file and asks the database itself.
 */
async function loadResults(query: URLSearchParams) {
  const search = readSearch(query);
  const first = await findTutors(search);
  // Keyed by the search, so "Show more" starts again for a new one.
  return <Results key={query.toString()} search={search} first={first} />;
}

function ResultsSkeleton() {
  return (
    <div role="status" aria-label="Searching" className="rounded-panel border border-line bg-surface">
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="flex items-start gap-4 border-b border-line px-5 py-4 last:border-b-0">
          <Skeleton className="size-12 shrink-0" />
          <div className="flex-1">
            <Skeleton className="h-4 w-40 max-w-full" />
            <Skeleton className="mt-2 h-3 w-64 max-w-full" />
            <Skeleton className="mt-3 h-3 w-52 max-w-full" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function FindView() {
  return (
    <>
      <PublicHeader>
        <h1 className="mt-4 text-display font-bold tracking-[-0.015em]">Find a tutor</h1>
        <p className="mt-1 text-rail-ink-2">Search by subject, level or course.</p>
        <Suspense>
          <SearchBox />
        </Suspense>
      </PublicHeader>
      <PublicMain>
        <Suspense>
          <SearchFilters />
        </Suspense>
        <Loaded load={loadResults} fallback={<ResultsSkeleton />} />
      </PublicMain>
      <PublicFooter />
    </>
  );
}
