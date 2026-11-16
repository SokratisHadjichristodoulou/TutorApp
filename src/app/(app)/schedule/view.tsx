"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "@/components/link";
import { Loaded } from "@/components/shell/loaded";
import { WeekGrid, type GridDay } from "@/components/schedule/week-grid";
import { buttonClass } from "@/components/ui/button";
import { PageHeader, PageSkeleton } from "@/components/ui/layout";
import { NewLessonButton } from "@/components/workspace/buttons";
import { LessonRow } from "@/components/workspace/lesson-row";
import { Workspace } from "@/components/workspace/workspace";
import { byGroupLesson, lessonsBetween } from "@/lib/data/queries";
import { toLessonLite, workspaceData } from "@/lib/data/workspace";
import { requireReadyTutor } from "@/lib/session";
import {
  addDays,
  dayBounds,
  dayKey,
  fmtDayLong,
  fmtDayRelative,
  isValidDay,
  minutesOfDay,
  stampParts,
  weekStart,
} from "@/lib/time";

function weekLabel(start: string, end: string) {
  const month = (day: string, withYear: boolean) =>
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "UTC",
      month: "long",
      ...(withYear ? { year: "numeric" } : {}),
    }).format(new Date(`${day}T12:00:00Z`));
  const d = (day: string) => String(Number(day.slice(8)));
  return start.slice(0, 7) === end.slice(0, 7)
    ? `${d(start)} – ${d(end)} ${month(end, true)}`
    : `${d(start)} ${month(start, start.slice(0, 4) !== end.slice(0, 4))} – ${d(end)} ${month(end, true)}`;
}

/** Side-by-side columns for lessons that overlap on the same day. */
function layoutDay<T extends { startMin: number; minutes: number }>(items: T[]) {
  const sorted = [...items].sort((a, b) => a.startMin - b.startMin);
  const placed: (T & { column: number; columns: number })[] = [];
  let cluster: (T & { column: number; columns: number })[] = [];
  let clusterEnd = -1;
  const flush = () => {
    const columns = Math.max(1, ...cluster.map((c) => c.column + 1));
    for (const item of cluster) item.columns = columns;
    cluster = [];
  };
  for (const item of sorted) {
    if (item.startMin >= clusterEnd) flush();
    const taken = new Set(
      cluster.filter((c) => c.startMin + c.minutes > item.startMin).map((c) => c.column),
    );
    let column = 0;
    while (taken.has(column)) column += 1;
    const entry = { ...item, column, columns: 1 };
    cluster.push(entry);
    placed.push(entry);
    clusterEnd = Math.max(clusterEnd, item.startMin + item.minutes);
  }
  flush();
  return placed;
}

async function loadSchedule(query: URLSearchParams) {
  const tutor = await requireReadyTutor();
  const now = new Date();
  const tz = tutor.timezone;
  const today = dayKey(now, tz);
  const week = query.get("week");
  const requested = week && isValidDay(week) ? week : today;
  const start = weekStart(requested);
  const end = addDays(start, 6);

  const [data, rows] = await Promise.all([
    workspaceData(tutor, now),
    // A group lesson is one row per student; the diary shows it once, for the whole group.
    lessonsBetween(tutor.userId, dayBounds(start, tz)[0], dayBounds(addDays(start, 7), tz)[0]).then((found) =>
      byGroupLesson(tutor.userId, found),
    ),
  ]);

  const studentMeeting = new Map(data.students.map((s) => [s.id, s.meetingUrl]));
  const groupMeeting = new Map(data.groups.map((g) => [g.id, g.meetingUrl]));
  const lessons = rows.map((row) => ({
    ...toLessonLite(
      row,
      tutor,
      now,
      row.session
        ? row.session.groupId
          ? groupMeeting.get(row.session.groupId)
          : null
        : studentMeeting.get(row.studentId),
    ),
    startMin: minutesOfDay(row.startsAt, tz),
  }));

  const earliest = Math.min(8 * 60, ...lessons.map((l) => l.startMin));
  const latest = Math.max(20 * 60, ...lessons.map((l) => Math.min(l.startMin + l.minutes, 24 * 60)));
  const startHour = Math.max(0, Math.floor(earliest / 60));
  const endHour = Math.min(24, Math.ceil(latest / 60));

  const days: GridDay[] = Array.from({ length: 7 }, (_, i) => {
    const day = addDays(start, i);
    const parts = stampParts(new Date(`${day}T12:00:00Z`), "UTC");
    return {
      day,
      weekday: parts.weekday,
      dayNumber: parts.day,
      label: fmtDayLong(day, today),
      isToday: day === today,
      lessons: layoutDay(lessons.filter((l) => l.day === day)),
    };
  });

  const nowMs = now.getTime();
  const weekHasToday = today >= start && today <= end;

  return (
    <Workspace data={data}>
      <PageHeader
        title="Schedule"
        subtitle={weekLabel(start, end)}
        actions={
          <>
            <div className="flex items-center gap-1">
              <Link
                href={`/schedule?week=${addDays(start, -7)}`}
                aria-label="Previous week"
                className={buttonClass({ variant: "secondary", className: "!w-11 !px-0 sm:!w-10" })}
              >
                <ChevronLeft className="size-5" aria-hidden="true" />
              </Link>
              <Link
                href="/schedule"
                aria-disabled={weekHasToday || undefined}
                className={buttonClass({ variant: "secondary" })}
              >
                This week
              </Link>
              <Link
                href={`/schedule?week=${addDays(start, 7)}`}
                aria-label="Next week"
                className={buttonClass({ variant: "secondary", className: "!w-11 !px-0 sm:!w-10" })}
              >
                <ChevronRight className="size-5" aria-hidden="true" />
              </Link>
            </div>
            <NewLessonButton />
          </>
        }
      />

      <div className="hidden md:block">
        <WeekGrid
          days={days}
          startHour={startHour}
          endHour={endHour}
          nowMin={weekHasToday ? minutesOfDay(now, tz) : null}
        />
      </div>

      <div className="flex flex-col gap-5 md:hidden">
        {days.map((d) => (
          <section key={d.day} aria-label={d.label}>
            <div className="mb-2 flex items-center justify-between">
              <h2 className={d.isToday ? "font-bold text-primary" : "font-bold"}>
                {d.isToday ? `Today, ${fmtDayLong(d.day, today).split(" ").slice(1).join(" ")}` : fmtDayRelative(d.day, today) === "Tomorrow" ? `Tomorrow, ${fmtDayLong(d.day, today).split(" ").slice(1).join(" ")}` : d.label}
              </h2>
              <NewLessonButton variant="ghost" size="sm" prefill={{ day: d.day }}>
                Add
              </NewLessonButton>
            </div>
            {d.lessons.length > 0 ? (
              <ul className="rounded-panel border border-line bg-surface">
                {d.lessons.map((lesson) => (
                  <LessonRow key={lesson.id} lesson={lesson} nowMs={nowMs} />
                ))}
              </ul>
            ) : (
              <p className="rounded-panel border border-dashed border-line-strong px-4 py-3 text-ink-3">
                No lessons
              </p>
            )}
          </section>
        ))}
      </div>
    </Workspace>
  );
}

export default function ScheduleView() {
  return <Loaded load={loadSchedule} fallback={<PageSkeleton rows={6} />} />;
}
