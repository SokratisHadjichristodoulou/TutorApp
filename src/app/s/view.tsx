"use client";

import { CalendarPlus, Users, Video } from "lucide-react";
import { LogoMark } from "@/components/logo";
import { Loaded } from "@/components/shell/loaded";
import { NotHere } from "@/components/shell/not-here";
import { ShelfEntries, StudentMaterials, type StudentMaterial } from "@/components/portal/student-materials";
import { AutoRefresh } from "@/components/shell/auto-refresh";
import { buttonClass } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/layout";
import { DateStamp } from "@/components/ui/stamps";
import { studentPageByToken, tokenFromPath } from "@/lib/data/portal";
import { firstName } from "@/lib/share";
import {
  dayKey,
  fmtCountdown,
  fmtDate,
  fmtDayLong,
  fmtDayShort,
  fmtTimeRange,
  stampParts,
  zoneCity,
} from "@/lib/time";

/**
 * The student's own page: the materials shelf, the homework and the next lesson to join.
 * Money never appears here; that is on the parent's page, behind a different link.
 */
async function loadStudentPage(_query: URLSearchParams, pathname: string) {
  const token = tokenFromPath(pathname);
  const page = await studentPageByToken(token);
  if (!page) return <NotHere />;

  const { student, tutor, nextLesson: next, homeworkLesson: homework } = page;
  const now = new Date();
  const tz = tutor.timezone;
  const today = dayKey(now, tz);
  const tutorFirst = firstName(tutor.name) || tutor.name;

  const month = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: tz });
  const shelf = (m: (typeof page.materials)[number]): StudentMaterial => ({
    id: m.id,
    kind: m.kind,
    title: m.title,
    url: m.url,
    body: m.body,
    fileName: m.fileName,
    mimeType: m.mimeType,
    sizeBytes: m.sizeBytes,
    fromStudent: m.fromFamily,
    dateLabel: fmtDate(dayKey(m.createdAt, tz), today),
    month: month.format(m.createdAt),
    setId: m.lesson ? m.lesson.id : null,
    lesson: m.lesson,
    at: m.createdAt.getTime(),
  });
  const items = page.materials.map(shelf);

  // A group lesson's link is the group's: never this student's own one-to-one link.
  const nextLink = next ? (next.meetingUrl ?? (next.groupName ? null : student.meetingUrl) ?? tutor.meetingUrl) : null;
  const countdown = next ? fmtCountdown(next.startsAt, next.minutes, now) : null;
  const joinNow = Boolean(next && nextLink && next.startsAt.getTime() - now.getTime() <= 15 * 60_000);
  // Only keep the page ticking when a lesson is close; otherwise it is read once and left alone.
  const lessonSoon = Boolean(next && next.startsAt.getTime() - now.getTime() <= 2 * 3_600_000);

  return (
    <>
      {lessonSoon ? <AutoRefresh /> : null}
      <header className="bg-rail pt-[env(safe-area-inset-top)] text-rail-ink">
        <div className="mx-auto max-w-2xl px-4 pt-6 pb-7 sm:px-6">
          <p className="flex items-center gap-2 text-rail-ink-2">
            <LogoMark className="size-5" />
            Lessons with {tutor.name}
          </p>
          <h1 dir="auto" className="mt-3 text-left text-display font-bold tracking-[-0.015em]">
            {student.name}
          </h1>
          {student.subject ? (
            <p dir="auto" className="mt-0.5 text-left text-rail-ink-2">
              {student.subject}
            </p>
          ) : null}
        </div>
      </header>

      <main className="mx-auto flex max-w-2xl flex-col gap-5 px-4 py-6 sm:px-6">
        {next ? (
          <section
            aria-label="Next lesson"
            className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-panel border border-line bg-surface px-4 py-3.5 sm:px-5"
          >
            <DateStamp parts={stampParts(next.startsAt, tz)} tone="upcoming" />
            <div className="min-w-0 flex-1 basis-40">
              <p className="text-meta font-semibold text-ink-2">
                {next.groupName ? (
                  <>
                    Next group lesson · <span dir="auto">{next.groupName}</span>
                  </>
                ) : (
                  "Next lesson"
                )}
              </p>
              <p className="font-bold">{fmtDayLong(dayKey(next.startsAt, tz), today)}</p>
              <p className="text-ink-2 tabular-nums">
                {fmtTimeRange(next.startsAt, next.minutes, tz)}
                {countdown ? <span className="font-semibold text-upcoming"> · {countdown}</span> : null}
              </p>
            </div>
            <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
              {nextLink ? (
                <a
                  href={nextLink}
                  target="_blank"
                  rel="noreferrer"
                  className={buttonClass({
                    variant: joinNow ? "join" : "secondary",
                    size: "lg",
                    className: "flex-1 sm:flex-none",
                  })}
                >
                  <Video className="size-5" aria-hidden="true" />
                  Join
                </a>
              ) : null}
              <a
                href={`/cal/${token}.ics`}
                aria-label="Add your lessons to your calendar"
                title="Add to calendar"
                className={buttonClass({ variant: "ghost", size: "lg" })}
              >
                <CalendarPlus className="size-5" aria-hidden="true" />
                <span className={nextLink ? "sm:sr-only" : undefined}>Calendar</span>
              </a>
            </div>
          </section>
        ) : null}

        {/* Each group the student is in, whether or not its next lesson is their next one, and
            even before the tutor has scheduled one. Never the other students in it. */}
        {page.groups.length > 0 ? (
          <section aria-labelledby="groups-heading" className="rounded-panel border border-line bg-surface">
            <h2 id="groups-heading" className="flex min-h-14 items-center border-b border-line px-4 py-2 text-lead font-bold sm:px-5">
              {page.groups.length === 1 ? "Your group" : "Your groups"}
            </h2>
            <ul>
              {page.groups.map((group) => {
                const lesson = group.nextLesson;
                const sameAsNext = Boolean(lesson && next && lesson.id === next.id);
                const link = lesson ? (lesson.meetingUrl ?? group.meetingUrl ?? tutor.meetingUrl) : null;
                const soon = Boolean(lesson && link && lesson.startsAt.getTime() - now.getTime() <= 15 * 60_000);
                return (
                  <li key={group.id} className="border-b border-line last:border-b-0">
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3.5 sm:px-5">
                      <span
                        aria-hidden="true"
                        className="flex size-10 shrink-0 items-center justify-center rounded-control bg-sunken text-ink-2"
                      >
                        <Users className="size-5" />
                      </span>
                      <div className="min-w-0 flex-1 basis-48">
                        <p dir="auto" className="text-left font-bold">
                          {group.name}
                        </p>
                        {group.subject ? (
                          <p dir="auto" className="text-left text-ink-2">
                            {group.subject}
                          </p>
                        ) : null}
                        <p className="text-ink-2 tabular-nums">
                          {lesson
                            ? sameAsNext
                              ? "Your next lesson, above."
                              : `Next: ${fmtDayLong(dayKey(lesson.startsAt, tz), today)}, ${fmtTimeRange(lesson.startsAt, lesson.minutes, tz)}`
                            : `No group lesson scheduled yet. When ${tutorFirst} adds one it appears here.`}
                        </p>
                      </div>
                      {link && !sameAsNext ? (
                        <a
                          href={link}
                          target="_blank"
                          rel="noreferrer"
                          className={buttonClass({ variant: soon ? "join" : "secondary", className: "w-full sm:w-auto" })}
                        >
                          <Video className="size-4" aria-hidden="true" />
                          Join
                        </a>
                      ) : null}
                    </div>
                    {/* What the tutor shared with the whole group, the same for everyone in it. */}
                    {group.materials.length > 0 ? (
                      <ul aria-label={`Shared with ${group.name}`} className="border-t border-line">
                        <ShelfEntries items={group.materials.map(shelf)} token={token} />
                      </ul>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </section>
        ) : null}

        {homework?.homework ? (
          <section className="rounded-panel border border-line bg-surface">
            <div className="flex min-h-14 items-center justify-between gap-3 border-b border-line px-4 py-2 sm:px-5">
              <h2 className="text-lead font-bold">Homework</h2>
              <span className="text-meta text-ink-2">
                Set {fmtDayShort(dayKey(homework.startsAt, tz), today)}
              </span>
            </div>
            <p dir="auto" className="p-4 text-left whitespace-pre-wrap sm:p-5">
              {homework.homework}
            </p>
          </section>
        ) : null}

        <section className="rounded-panel border border-line bg-surface">
          <div className="flex min-h-14 items-center border-b border-line px-4 py-2 sm:px-5">
            <h2 className="text-lead font-bold">Materials</h2>
          </div>
          <StudentMaterials token={token} tutorFirstName={tutorFirst} items={items} />
        </section>

        <footer className="px-1 pt-2 pb-10 text-meta text-ink-3">
          <p>
            Times are shown in {zoneCity(tz)} time. This page is yours: anyone with the link can
            open it, so keep it to yourself.
          </p>
          <p className="mt-2">
            Something missing? Write to {tutorFirst} at{" "}
            <a href={`mailto:${tutor.email}`} className="underline">
              {tutor.email}
            </a>
            .
          </p>
        </footer>
      </main>
    </>
  );
}

function Loading() {
  return (
    <div role="status" aria-label="Loading">
      <div className="bg-rail">
        <div className="mx-auto max-w-2xl px-4 pt-6 pb-7 sm:px-6">
          <div className="h-5 w-44 rounded-[6px] bg-rail-hover" />
          <div className="mt-4 h-8 w-56 rounded-[6px] bg-rail-hover" />
        </div>
      </div>
      <div className="mx-auto flex max-w-2xl flex-col gap-5 px-4 py-6 sm:px-6">
        <Skeleton className="h-20 w-full rounded-panel" />
        <Skeleton className="h-80 w-full rounded-panel" />
      </div>
    </div>
  );
}

export default function StudentPageView() {
  return <Loaded load={loadStudentPage} fallback={<Loading />} />;
}
