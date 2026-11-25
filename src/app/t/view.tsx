"use client";

import { NotListed } from "@/components/directory/not-listed";
import { PublicFooter, PublicHeader, PublicMain } from "@/components/directory/public-shell";
import { TutorBody, TutorHeading, TutorTitle } from "@/components/directory/tutor-public";
import { Loaded } from "@/components/shell/loaded";
import { Skeleton } from "@/components/ui/layout";
import { tutorPage } from "@/lib/data/find";
import { tokenFromPath } from "@/lib/data/portal";

/**
 * A tutor's public page: who they are, what they teach, and a way to write to them. Only what
 * the tutor published is here; their students, lessons and money are never read.
 */
async function loadTutorPage(query: URLSearchParams, pathname: string) {
  const slug = tokenFromPath(pathname);
  // A tutor looking at their own page before it is public. Loaded only when asked for, so the
  // public page never carries the signed-in app's code.
  if (query.get("preview") === "1") {
    const { myPreview } = await import("@/lib/data/directory");
    const mine = await myPreview(slug);
    if (mine) {
      return (
        <>
          <TutorTitle name={mine.tutor.name} />
          <p role="status" className="bg-upcoming-soft px-4 py-2.5 text-center font-semibold text-upcoming">
            {mine.listed
              ? "A preview of your page. The buttons are switched off here."
              : "A preview. Only you can see this page until it is published and approved."}
          </p>
          <PublicHeader>
            <TutorHeading tutor={mine.tutor} />
          </PublicHeader>
          <PublicMain>
            <TutorBody tutor={mine.tutor} preview />
          </PublicMain>
          <PublicFooter />
        </>
      );
    }
  }

  const tutor = await tutorPage(slug);
  if (!tutor) return <NotListed />;
  return (
    <>
      <TutorTitle name={tutor.name} />
      <PublicHeader>
        <TutorHeading tutor={tutor} />
      </PublicHeader>
      <PublicMain>
        <TutorBody tutor={tutor} />
      </PublicMain>
      <PublicFooter />
    </>
  );
}

function TutorPageSkeleton() {
  return (
    <div role="status" aria-label="Loading">
      <div className="bg-rail">
        <div className="mx-auto flex max-w-2xl items-center gap-4 px-4 pt-20 pb-7 sm:px-6">
          <div className="size-20 rounded-control bg-rail-active" />
          <div className="h-8 w-48 rounded-control bg-rail-active" />
        </div>
      </div>
      <div className="mx-auto flex max-w-2xl flex-col gap-5 px-4 py-6 sm:px-6">
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-56 w-full" />
      </div>
    </div>
  );
}

export default function TutorPageView() {
  return <Loaded load={loadTutorPage} fallback={<TutorPageSkeleton />} />;
}
