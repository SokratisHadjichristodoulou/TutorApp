"use client";

import { Users, Video } from "lucide-react";
import { ShelfEntries, shelfItem } from "@/components/portal/student-materials";
import { buttonClass } from "@/components/ui/button";
import type { StudentPage } from "@/lib/data/portal";
import { dayKey, fmtDayLong, fmtTimeRange } from "@/lib/time";

/**
 * Each group the student is in, with its next lesson and what the tutor shared with the whole
 * group, whether or not that lesson is the student's next one, and even before the tutor has
 * scheduled one. Never the other students in it.
 */
export function StudentGroups({
  page,
  token,
  tutorFirst,
  tz,
  now,
  label,
}: {
  page: Pick<StudentPage, "groups" | "nextLesson" | "tutor">;
  token: string;
  tutorFirst: string;
  /** The time zone times are shown in. */
  tz: string;
  now: Date;
  label?: string;
}) {
  const today = dayKey(now, tz);
  const next = page.nextLesson;
  return (
    <ul aria-label={label} className="card overflow-clip py-1">
      {page.groups.map((group) => {
        const lesson = group.nextLesson;
        const sameAsNext = Boolean(lesson && next && lesson.id === next.id);
        const link = lesson ? (lesson.meetingUrl ?? group.meetingUrl ?? page.tutor.meetingUrl) : null;
        const soon = Boolean(lesson && link && lesson.startsAt.getTime() - now.getTime() <= 15 * 60_000);
        return (
          <li key={group.id} className="sep">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3.5 sm:px-5">
              <span
                aria-hidden="true"
                className="flex size-10 shrink-0 items-center justify-center rounded-control bg-sunken text-ink-2"
              >
                <Users className="size-5" />
              </span>
              <div className="min-w-0 flex-1 basis-48">
                <p dir="auto" className="text-left font-semibold">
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
              <ul aria-label={`Shared with ${group.name}`} className="sep-top">
                <ShelfEntries items={group.materials.map((m) => shelfItem(m, tz, today))} token={token} />
              </ul>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}
