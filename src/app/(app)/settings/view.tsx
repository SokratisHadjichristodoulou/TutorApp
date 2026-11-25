"use client";

import { CalendarLink } from "@/components/settings/calendar-link";
import { ProfileForm } from "@/components/settings/profile-form";
import { Loaded } from "@/components/shell/loaded";
import { Button } from "@/components/ui/button";
import { PageHeader, PageSkeleton, Panel } from "@/components/ui/layout";
import { signOut } from "@/lib/actions/settings";
import Link from "@/components/link";
import { buttonClass } from "@/components/ui/button";
import { myProfile } from "@/lib/data/directory";
import { requireReadyTutor } from "@/lib/session";
import { appOrigin } from "@/lib/urls";

async function loadSettings() {
  const tutor = await requireReadyTutor();
  const origin = appOrigin();
  const profile = await myProfile(tutor.userId).catch(() => null);
  return (
    <>
      <PageHeader title="Settings" />
      <div className="flex max-w-3xl flex-col gap-5">
        <Panel title="You and your lessons">
          <ProfileForm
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
        </Panel>

        <Panel title="Your public profile">
          <p className="max-w-[62ch] text-ink-2">
            {profile?.published
              ? profile.approved
                ? "Published: students can find you by the courses you teach, and write to you."
                : "Published, and waiting to be approved before it shows in the search."
              : "List the courses you teach so new students can find you. Nothing is public until you publish it."}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href="/profile" className={buttonClass({ variant: "secondary" })}>
              {profile ? "Edit your profile" : "Set up your profile"}
            </Link>
            <Link href="/requests" className={buttonClass({ variant: "ghost" })}>
              Requests
            </Link>
          </div>
        </Panel>

        <Panel title="Lessons in your own calendar">
          <p className="mb-4 max-w-[62ch] text-ink-2">
            Subscribe to this address in Google Calendar, Apple Calendar or Outlook and every
            lesson appears there, with its meeting link. It updates by itself about once an hour.
          </p>
          <CalendarLink url={`${origin}/cal/${tutor.calendarToken}.ics`} />
        </Panel>

        <Panel title="Account">
          <p className="text-ink-2">
            Signed in as <span className="font-semibold text-ink">{tutor.email}</span>
          </p>
          <form action={signOut} className="mt-4">
            <Button type="submit" variant="secondary">
              Sign out
            </Button>
          </form>
        </Panel>
      </div>
    </>
  );
}

export default function SettingsView() {
  return <Loaded load={loadSettings} fallback={<PageSkeleton rows={4} />} />;
}
