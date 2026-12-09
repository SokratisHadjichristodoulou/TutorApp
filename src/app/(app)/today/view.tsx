"use client";

import { ArrowRight, Video } from "lucide-react";
import Link from "@/components/link";
import { Loaded } from "@/components/shell/loaded";
import { AutoRefresh } from "@/components/shell/auto-refresh";
import { buttonClass } from "@/components/ui/button";
import { EmptyState, PageHeader, PageSkeleton, Panel } from "@/components/ui/layout";
import { DateStamp, Stamped } from "@/components/ui/stamps";
import { GroupMark, StudentAvatar, StudentDot } from "@/components/ui/student";
import { NewLessonButton, RemindButton } from "@/components/workspace/buttons";
import { LessonMenu, LessonRow, QuickDoneButton, ToLogStamp } from "@/components/workspace/lesson-row";
import { Workspace } from "@/components/workspace/workspace";
import {
  byGroupLesson,
  ledgersByStudent,
  lessonsBetween,
  lessonsToLog,
  nextLesson,
} from "@/lib/data/queries";
import { newEnquiries } from "@/lib/data/directory";
import { toLessonLite, workspaceData } from "@/lib/data/workspace";
import { groupHref, studentHref } from "@/lib/links";
import { formatMoney } from "@/lib/money";
import { owedByParent } from "@/lib/owed";
import { requireReadyTutor } from "@/lib/session";
import { firstNames, owedFor } from "@/lib/share";
import {
  addDays,
  dayBounds,
  dayKey,
  fmtCountdown,
  fmtDayLong,
  fmtDayRelative,
  fmtTimeRange,
  stampParts,
} from "@/lib/time";

async function loadToday() {
  const tutor = await requireReadyTutor();
  const now = new Date();
  const tz = tutor.timezone;
  const today = dayKey(now, tz);
  const weekEnd = dayBounds(addDays(today, 7), tz)[0];

  // A group lesson is one row per student; here it shows once, for the whole group.
  const [data, next, toLog, coming, ledgers, requests] = await Promise.all([
    workspaceData(tutor, now),
    nextLesson(tutor.userId, now),
    lessonsToLog(tutor.userId, now).then((rows) => byGroupLesson(tutor.userId, rows)),
    lessonsBetween(tutor.userId, now, weekEnd).then((rows) => byGroupLesson(tutor.userId, rows)),
    ledgersByStudent(tutor.userId),
    // Requests from the public page. Today must open even if they cannot be read.
    newEnquiries(tutor.userId).catch(() => []),
  ]);

  const nowMs = now.getTime();
  const studentMeeting = new Map(data.students.map((s) => [s.id, s.meetingUrl]));
  const groupMeeting = new Map(data.groups.map((g) => [g.id, g.meetingUrl]));
  const lite = (lesson: (typeof coming)[number]) =>
    toLessonLite(
      lesson,
      tutor,
      now,
      lesson.session
        ? lesson.session.groupId
          ? groupMeeting.get(lesson.session.groupId)
          : null
        : studentMeeting.get(lesson.studentId),
    );
  const sameLesson = (a: (typeof coming)[number], b: typeof next) =>
    Boolean(b) && (a.id === b!.id || (a.session !== null && a.session.sessionId === b!.session?.sessionId));

  // One row per parent: brothers and sisters are billed, and reminded, together.
  const owed = owedByParent(data.students, ledgers);
  const owedTotal = owed.reduce((sum, group) => sum + group.balanceCents, 0);

  const upcoming = coming.filter((l) => l.status === "scheduled" && !sameLesson(l, next));
  const nextLite = next ? lite(next) : null;
  const countdown = next ? fmtCountdown(next.startsAt, next.minutes, now) : null;
  const joinNow = Boolean(
    nextLite?.meetingUrl && next && next.startsAt.getTime() - nowMs <= 15 * 60_000,
  );

  return (
    <Workspace data={data}>
      <AutoRefresh />
      <PageHeader
        title={fmtDayLong(today)}
        subtitle={
          data.students.length === 0
            ? "Let's get your first student in."
            : toLog.length > 0
              ? `${toLog.length} ${toLog.length === 1 ? "lesson needs" : "lessons need"} logging.`
              : "Everything is logged."
        }
        actions={data.students.length > 0 ? <NewLessonButton /> : null}
      />

      {data.students.length === 0 ? (
        <Panel>
          <h2 className="text-title font-bold">Three steps and you're running</h2>
          <ol className="mt-5 grid gap-5 md:grid-cols-3">
            {[
              ["Add a student", "Their name, the parent's contact and your rate for them."],
              ["Put the lessons in", "One-off or every week. Add your meeting link once."],
              ["Send two invites", "The student signs up to see their materials. The parent signs up for the lesson record and the balance."],
            ].map(([title, body], index) => (
              <li key={title} className="flex gap-3">
                <span className="stamp stamp-quiet h-fit">{index + 1}</span>
                <span>
                  <span className="block font-semibold">{title}</span>
                  <span className="block text-ink-2">{body}</span>
                </span>
              </li>
            ))}
          </ol>
          <Link href="/students?new=1" className={buttonClass({ size: "lg", className: "mt-7" })}>
            Add your first student
          </Link>
        </Panel>
      ) : (
        <div className="grid grid-cols-1 items-start gap-7 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-8">
          {/* On a phone the four panels are one list, ordered by what needs doing first. */}
          <div className="contents lg:flex lg:min-w-0 lg:flex-col lg:gap-8">
            <Panel title="Next lesson" className="order-1 min-w-0 lg:order-none">
              {next && nextLite ? (
                <div className="flex flex-wrap items-center gap-x-5 gap-y-4">
                  <div className="flex min-w-0 flex-1 basis-64 items-center gap-4">
                    <DateStamp parts={stampParts(next.startsAt, tz)} tone="upcoming" />
                    <div className="min-w-0">
                      {/* The one lesson this panel is about: its name gets two lines before it is cut. */}
                      <p className="flex items-baseline gap-2 text-title font-semibold">
                        {next.session ? (
                          <GroupMark hue={next.studentHue} className="self-center" />
                        ) : (
                          <StudentDot hue={next.studentHue} />
                        )}
                        <Link
                          href={
                            next.session?.groupId ? groupHref(next.session.groupId) : studentHref(next.studentId)
                          }
                          dir="auto"
                          className="line-clamp-2 text-left hover:underline"
                        >
                          {next.studentName}
                        </Link>
                      </p>
                      <p className="mt-0.5 text-ink tabular-nums">
                        {fmtDayRelative(dayKey(next.startsAt, tz), today)},{" "}
                        {fmtTimeRange(next.startsAt, next.minutes, tz)}
                        {next.session ? ` · ${next.session.members.length} students` : null}
                        {countdown ? (
                          <span className="font-semibold text-upcoming"> · {countdown}</span>
                        ) : null}
                      </p>
                      {next.topic ? (
                        <p dir="auto" className="mt-1 line-clamp-2 text-left text-ink-2">
                          {next.topic}
                        </p>
                      ) : null}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {nextLite.meetingUrl ? (
                      <a
                        href={nextLite.meetingUrl}
                        target="_blank"
                        rel="noreferrer"
                        className={buttonClass({ variant: joinNow ? "join" : "secondary" })}
                      >
                        <Video className="size-5" aria-hidden="true" />
                        Join lesson
                      </a>
                    ) : (
                      <Link href="/settings" className={buttonClass({ variant: "secondary" })}>
                        Add a meeting link
                      </Link>
                    )}
                    <LessonMenu lesson={nextLite} showStudent />
                  </div>
                </div>
              ) : (
                <EmptyState
                  className="!p-0"
                  title="Nothing in the diary"
                  action={<NewLessonButton variant="secondary">Schedule a lesson</NewLessonButton>}
                >
                  When you add a lesson it shows up here with its Join button.
                </EmptyState>
              )}
            </Panel>

            <Panel
              title="Next 7 days"
              className="order-3 min-w-0 lg:order-none"
              flush
              action={
                <Link href="/schedule" className={buttonClass({ variant: "ghost", size: "sm" })}>
                  Schedule
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              }
            >
              {upcoming.length > 0 ? (
                <ul>
                  {upcoming.map((lesson) => (
                    <LessonRow key={lesson.id} lesson={lite(lesson)} nowMs={nowMs} />
                  ))}
                </ul>
              ) : (
                <EmptyState title={next ? "Nothing else this week" : "A clear week"}>
                  Repeating lessons save the most time: add one and pick "Every week".
                </EmptyState>
              )}
            </Panel>
          </div>

          <div className="contents lg:flex lg:min-w-0 lg:flex-col lg:gap-8">
            <Panel
              title="To log"
              className="order-2 min-w-0 lg:order-none"
              flush
              action={toLog.length > 0 ? <Stamped tone="quiet">{toLog.length}</Stamped> : null}
            >
              {toLog.length > 0 ? (
                <ul>
                  {toLog.slice(0, 6).map((lesson) => {
                    const item = lite(lesson);
                    return (
                      <li
                        key={lesson.id}
                        className="sep flex items-center gap-3 px-4 py-2.5 [--sep-inset:4.75rem] sm:px-5 sm:[--sep-inset-sm:5rem]"
                      >
                        <ToLogStamp lessonId={lesson.id} parts={stampParts(lesson.startsAt, tz)} />
                        <div className="min-w-0 flex-1">
                          <p className="flex items-center gap-2 font-semibold">
                            {lesson.session ? <GroupMark hue={lesson.studentHue} /> : <StudentDot hue={lesson.studentHue} />}
                            <span dir="auto" className="truncate">
                              {lesson.studentName}
                            </span>
                          </p>
                          <p className="text-ink-2 tabular-nums">
                            {fmtTimeRange(lesson.startsAt, lesson.minutes, tz)}
                          </p>
                        </div>
                        <QuickDoneButton lesson={item} />
                        <LessonMenu lesson={item} showStudent />
                      </li>
                    );
                  })}
                  {toLog.length > 6 ? (
                    <li className="px-4 py-3 text-ink-2 sm:px-5">
                      and {toLog.length - 6} more on the{" "}
                      <Link href="/schedule" className="underline">
                        schedule
                      </Link>
                    </li>
                  ) : null}
                </ul>
              ) : (
                <EmptyState title="All caught up">
                  After a lesson ends it waits here until you log it. That is what puts it on the
                  parent's page and on their bill.
                </EmptyState>
              )}
            </Panel>

            {requests.length > 0 ? (
              <Panel
                title="New requests"
                className="order-2 min-w-0 lg:order-none"
                flush
                action={<Stamped tone="upcoming">{requests.length}</Stamped>}
              >
                <ul>
                  {requests.slice(0, 3).map((request) => (
                    <li key={request.id} className="sep [--sep-inset:4.75rem] sm:[--sep-inset-sm:5rem]">
                      <Link
                        href="/requests"
                        className="flex items-center gap-3 px-4 py-2.5 transition-[background-color] duration-150 ease-out hover:bg-sunken active:bg-sunken sm:px-5"
                      >
                        <DateStamp parts={stampParts(request.createdAt, tz)} tone="upcoming" />
                        <span className="min-w-0 flex-1">
                          <span dir="auto" className="block truncate text-left font-semibold">
                            {request.fromName}
                          </span>
                          <span dir="auto" className="block truncate text-left text-ink-2">
                            {request.courseTitle ?? request.message}
                          </span>
                        </span>
                        <ArrowRight className="size-5 shrink-0 text-ink-3" aria-hidden="true" />
                      </Link>
                    </li>
                  ))}
                  <li className="px-4 py-3 text-ink-2 sm:px-5">
                    {requests.length > 3 ? `and ${requests.length - 3} more. ` : null}
                    <Link href="/requests" className="font-semibold text-ink underline">
                      Answer in Requests
                    </Link>
                  </li>
                </ul>
              </Panel>
            ) : null}

            <Panel
              title="Owed to you"
              className="order-4 min-w-0 lg:order-none"
              flush
              action={
                owedTotal > 0 ? (
                  <span className="text-lead font-[650] text-due tabular-nums">
                    {formatMoney(owedTotal, tutor.currency)}
                  </span>
                ) : null
              }
            >
              {owed.length > 0 ? (
                <ul>
                  {owed.slice(0, 5).map((group) => {
                    const first = group.rows[0].student;
                    const names = group.rows.map((row) => row.student.name);
                    return (
                      <li
                        key={group.key}
                        className="sep flex items-center gap-3 px-4 py-3 [--sep-inset:3.75rem] sm:px-5 sm:[--sep-inset-sm:4rem]"
                      >
                        <span className="flex shrink-0 -space-x-2">
                          {group.rows.slice(0, 2).map(({ student }) => (
                            <StudentAvatar
                              key={student.id}
                              name={student.name}
                              hue={student.hue}
                              size="sm"
                              className="ring-2 ring-surface"
                            />
                          ))}
                        </span>
                        <div className="min-w-0 flex-1">
                          <Link
                            href={studentHref(first.id, "payments")}
                            dir="auto"
                            className="block truncate text-left font-semibold hover:underline"
                          >
                            {names.length > 1 ? firstNames(names) : first.name}
                          </Link>
                          <p className="text-ink-2 tabular-nums">
                            {formatMoney(group.balanceCents, tutor.currency)}
                            {owedFor(group.unpaidLessons, group.unpaidMonths)
                              ? ` · ${owedFor(group.unpaidLessons, group.unpaidMonths)}`
                              : ""}
                          </p>
                        </div>
                        <RemindButton
                          studentIds={group.rows.map((row) => row.student.id)}
                          balanceCents={group.balanceCents}
                          unpaidLessons={group.unpaidLessons}
                          unpaidMonths={group.unpaidMonths}
                        />
                      </li>
                    );
                  })}
                  {owed.length > 5 ? (
                    <li className="px-4 py-3 sm:px-5">
                      <Link href="/payments" className="text-ink-2 underline">
                        See all {owed.length}
                      </Link>
                    </li>
                  ) : null}
                </ul>
              ) : (
                <EmptyState title="Nobody owes you anything">
                  A logged lesson adds its price to the parent's balance. Record a payment and it
                  clears the oldest lessons first.
                </EmptyState>
              )}
            </Panel>
          </div>
        </div>
      )}
    </Workspace>
  );
}

export default function TodayView() {
  return <Loaded load={loadToday} fallback={<PageSkeleton rows={4} />} />;
}
