import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Wordmark } from "@/components/logo";
import { ProfileForm } from "@/components/settings/profile-form";
import { Skeleton } from "@/components/ui/layout";
import { requireTutor } from "@/lib/session";

export const metadata: Metadata = { title: "Set up" };

async function Setup() {
  const tutor = await requireTutor();
  if (tutor.onboardedAt) redirect("/today");
  return (
    <>
      <h1 className="text-display font-bold tracking-[-0.015em]">
        Welcome, {tutor.name.split(" ")[0]}. A few basics first.
      </h1>
      <p className="mt-2 max-w-[56ch] text-lead text-ink-2">
        These set the defaults for new lessons. You can change any of them later in Settings.
      </p>
      <div className="mt-8">
        <ProfileForm
          firstRun
          values={{
            name: tutor.name,
            timezone: tutor.timezone,
            currency: tutor.currency,
            rateCents: tutor.rateCents,
            lessonMinutes: tutor.lessonMinutes,
            meetingUrl: tutor.meetingUrl,
            paymentNote: tutor.paymentNote,
            phone: tutor.phone,
          }}
        />
      </div>
    </>
  );
}

export default function WelcomePage() {
  return (
    <div className="min-h-dvh">
      <header className="bg-rail px-5 pt-[env(safe-area-inset-top)] text-rail-ink sm:px-10">
        <div className="mx-auto flex h-14 max-w-2xl items-center">
          <Wordmark className="text-lead" />
        </div>
      </header>
      <main className="mx-auto max-w-2xl px-5 py-10 sm:px-10 sm:py-14">
        <Suspense
          fallback={
            <div role="status" aria-label="Loading">
              <Skeleton className="h-9 w-80 max-w-full" />
              <Skeleton className="mt-4 h-5 w-96 max-w-full" />
              <Skeleton className="mt-10 h-64 w-full" />
            </div>
          }
        >
          <Setup />
        </Suspense>
      </main>
    </div>
  );
}
