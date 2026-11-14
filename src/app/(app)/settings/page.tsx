import type { Metadata } from "next";
import { Suspense } from "react";
import { CalendarLink } from "@/components/settings/calendar-link";
import { ProfileForm } from "@/components/settings/profile-form";
import { Button } from "@/components/ui/button";
import { PageHeader, PageSkeleton, Panel } from "@/components/ui/layout";
import { signOut } from "@/lib/actions/settings";
import { requireReadyTutor } from "@/lib/session";
import { appOrigin } from "@/lib/urls";

export const metadata: Metadata = { title: "Settings" };

async function Settings() {
  const [tutor, origin] = await Promise.all([requireReadyTutor(), appOrigin()]);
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

export default function SettingsPage() {
  return (
    <Suspense fallback={<PageSkeleton rows={4} />}>
      <Settings />
    </Suspense>
  );
}
