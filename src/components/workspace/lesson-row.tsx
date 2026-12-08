"use client";

import clsx from "clsx";
import {
  CalendarClock,
  CircleSlash,
  ClipboardCheck,
  MoreHorizontal,
  RotateCcw,
  Send,
  Trash2,
  User,
  Users,
  Video,
} from "lucide-react";
import Link from "@/components/link";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button, IconButton, buttonClass } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Menu, MenuContent, MenuItem, MenuLink, MenuSeparator, MenuTrigger } from "@/components/ui/menu";
import { DateStamp, MoneyStamp, StatusStamp, lessonTone } from "@/components/ui/stamps";
import { GroupMark, StudentDot } from "@/components/ui/student";
import { deleteGroupLesson, markGroupLessonDone, reopenGroupLesson } from "@/lib/actions/groups";
import { deleteLesson, markLessonDone, reopenLesson } from "@/lib/actions/lessons";
import type { ChargeState } from "@/lib/ledger";
import { groupHref, studentHref } from "@/lib/links";
import { formatMoney } from "@/lib/money";
import { firstName, groupLessonMessage, groupSummaryMessage, lessonMessage } from "@/lib/share";
import type { Stamp } from "@/lib/time";
import type { LessonLite } from "./types";
import { useWorkspace } from "./workspace";

const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const WEEKDAYS = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];

function stampOf(lesson: LessonLite) {
  const [y, m, d] = lesson.day.split("-").map(Number);
  return {
    day: String(d),
    month: MONTHS[m - 1],
    weekday: WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()],
    year: String(y),
    time: lesson.time,
  };
}

/** True from 15 minutes before the start until the lesson ends. */
function isJoinable(lesson: LessonLite, nowMs: number) {
  if (lesson.status !== "scheduled" || !lesson.meetingUrl || lesson.ended) return false;
  return Date.parse(lesson.startsAt) - nowMs <= 15 * 60_000;
}

export function LessonRow({
  lesson,
  showStudent = true,
  onGroupPage = false,
  money,
  nowMs,
}: {
  lesson: LessonLite;
  showStudent?: boolean;
  /** Shown on the group's own page, so the menu does not offer to open it. */
  onGroupPage?: boolean;
  /** Paid, part paid or due, when this lesson counts towards the balance. */
  money?: ChargeState | null;
  /** Server time when the page rendered, so the first paint matches. */
  nowMs: number;
}) {
  const ws = useWorkspace();
  const tone = lessonTone(lesson.status, lesson.ended);
  const joinable = isJoinable(lesson, nowMs);
  const openPrimary = () => (tone === "upcoming" ? ws.editLesson(lesson) : ws.logLesson(lesson));
  const detail =
    lesson.status === "scheduled"
      ? lesson.topic
      : (lesson.summary ?? lesson.topic);
  const wholeGroup = lesson.members !== null;
  // On a student's page a group lesson is their own row: say which group it belongs to.
  const groupNote = lesson.group && !wholeGroup ? lesson.group.name : null;

  return (
    <li
      className={clsx(
        "sep flex items-center gap-3 px-4 py-2.5 [--sep-inset:4.75rem] sm:gap-4 sm:px-5 sm:[--sep-inset-sm:5.25rem]",
        tone === "void" && "text-ink-3",
      )}
    >
      {/* The stamp lands only once the row shows the logged lesson, so the new ink is what lands. */}
      <DateStamp
        parts={stampOf(lesson)}
        tone={tone}
        land={lesson.status === "scheduled" ? undefined : ws.landing("lesson", lesson.id)}
      />

      <button
        type="button"
        onClick={openPrimary}
        className="-my-1 min-w-0 flex-1 origin-left cursor-pointer rounded-control py-1 text-left transition-[scale] duration-150 ease-out active:scale-[0.98]"
      >
        <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
          {showStudent ? (
            <span className="flex min-w-0 items-center gap-2">
              {wholeGroup ? <GroupMark hue={lesson.studentHue} /> : <StudentDot hue={lesson.studentHue} />}
              <span dir="auto" className={clsx("truncate font-semibold", tone === "void" && "line-through")}>
                {lesson.studentName}
              </span>
            </span>
          ) : null}
          <span
            className={clsx(
              "whitespace-nowrap tabular-nums",
              showStudent ? "text-ink-2" : "font-semibold",
              tone === "void" && "line-through",
            )}
          >
            {lesson.time} – {lesson.endTime}
          </span>
          {wholeGroup ? (
            <span className="whitespace-nowrap text-ink-2 tabular-nums">
              · {lesson.members!.length} {lesson.members!.length === 1 ? "student" : "students"}
            </span>
          ) : groupNote ? (
            <span className="flex min-w-0 items-center gap-1 text-ink-2">
              <Users className="size-3.5 shrink-0" aria-hidden="true" />
              <span className="sr-only">Group: </span>
              <span dir="auto" className="truncate">
                {groupNote}
              </span>
            </span>
          ) : null}
        </span>
        {/* Two lines at most: a 4,000-character summary must not turn one row into a page.
            No `block` here: it would undo the clamp's own display value, and nothing would clamp. */}
        <span dir="auto" className={clsx("mt-0.5 line-clamp-2", tone === "void" ? "text-ink-3" : "text-ink-2")}>
          {detail ??
            (tone === "tolog"
              ? "Not logged yet"
              : tone === "upcoming"
                ? "No topic yet"
                : tone === "void"
                  ? "Cancelled"
                  : tone === "warn"
                    ? "Student missed it"
                    : "No notes")}
        </span>
      </button>

      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
        <span className="hidden items-center gap-1.5 sm:flex">
          {tone === "warn" || tone === "void" ? <StatusStamp tone={tone} /> : null}
          {money ? (
            <MoneyStamp
              state={money}
              amount={money === "paid" ? undefined : formatMoney(lesson.priceCents, ws.currency)}
            />
          ) : tone === "done" ? (
            <StatusStamp tone="done" />
          ) : null}
        </span>
        {joinable ? (
          <a
            href={lesson.meetingUrl!}
            target="_blank"
            rel="noreferrer"
            className={buttonClass({ variant: "join", size: "sm" })}
          >
            <Video className="size-4" aria-hidden="true" />
            Join
          </a>
        ) : null}
        {tone === "tolog" ? (
          <Button variant="secondary" size="sm" onClick={() => ws.logLesson(lesson)}>
            Log
          </Button>
        ) : null}
        <LessonMenu lesson={lesson} showStudent={showStudent} onGroupPage={onGroupPage} />
      </div>
    </li>
  );
}

export function LessonMenu({
  lesson,
  showStudent,
  onGroupPage = false,
}: {
  lesson: LessonLite;
  showStudent?: boolean;
  onGroupPage?: boolean;
}) {
  const ws = useWorkspace();
  const [confirming, setConfirming] = useState(false);
  const [pending, startTransition] = useTransition();
  const student = ws.studentById(lesson.studentId);
  const logged = lesson.status !== "scheduled";
  // Shown for the whole group (Today, Schedule, the group's page): every action is for everyone.
  const wholeGroup = lesson.members !== null && lesson.group !== null;
  const groupId = lesson.group?.id ?? null;

  function remove(scope: "one" | "following") {
    startTransition(async () => {
      const result = wholeGroup
        ? await deleteGroupLesson(lesson.group!.sessionId, scope)
        : await deleteLesson(lesson.id, scope);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      setConfirming(false);
      toast.success(result.data.deleted === 1 ? "Lesson deleted" : `${result.data.deleted} lessons deleted`);
    });
  }

  function messageGroup() {
    if (!lesson.group) return;
    ws.share(
      logged
        ? {
            title: "Send the lesson summary",
            subject: `${lesson.group.name} on ${lesson.dateLabel}`,
            to: "group",
            text: groupSummaryMessage({
              groupName: lesson.group.name,
              tutorName: ws.tutorName,
              dateLabel: lesson.dateLabel,
              summary: lesson.summary,
              homework: lesson.homework,
            }),
          }
        : {
            title: "Send the lesson link",
            subject: `${lesson.group.name} on ${lesson.dateLabel}`,
            to: "group",
            text: groupLessonMessage({
              groupName: lesson.group.name,
              tutorName: ws.tutorName,
              dateLabel: lesson.dateLabel,
              time: lesson.time,
              topic: lesson.topic,
              meetingUrl: lesson.meetingUrl,
            }),
          },
    );
  }

  return (
    <>
      <Menu>
        <MenuTrigger
          render={
            <IconButton label={`More for ${lesson.studentName}, ${lesson.dateLabel} at ${lesson.time}`}>
              <MoreHorizontal className="size-5" aria-hidden="true" />
            </IconButton>
          }
        />
        <MenuContent>
          {logged ? (
            <>
              <MenuItem onClick={() => ws.logLesson(lesson)}>
                <ClipboardCheck aria-hidden="true" />
                Edit the record
              </MenuItem>
              {wholeGroup && lesson.status === "completed" ? (
                <MenuItem onClick={messageGroup}>
                  <Send aria-hidden="true" />
                  Message the group
                </MenuItem>
              ) : !wholeGroup && student && lesson.status === "completed" ? (
                <MenuItem
                  onClick={() =>
                    ws.share({
                      title: "Send the lesson summary",
                      subject: `${student.name}'s lesson on ${lesson.dateLabel}`,
                      studentId: student.id,
                      text: lessonMessage({
                        parentName: student.parentName,
                        studentName: student.name,
                        tutorName: ws.tutorName,
                        dateLabel: lesson.dateLabel,
                        summary: lesson.summary,
                        homework: lesson.homework,
                        url: student.parentUrl ?? student.studentUrl,
                      }),
                    })
                  }
                >
                  <Send aria-hidden="true" />
                  Send to parent
                </MenuItem>
              ) : null}
              <MenuItem
                onClick={() =>
                  startTransition(async () => {
                    const result = wholeGroup
                      ? await reopenGroupLesson(lesson.group!.sessionId)
                      : await reopenLesson(lesson.id);
                    if (result.ok) toast.success("Lesson put back to scheduled");
                    else toast.error(result.error);
                  })
                }
              >
                <RotateCcw aria-hidden="true" />
                Undo the log
              </MenuItem>
            </>
          ) : (
            <>
              <MenuItem onClick={() => ws.editLesson(lesson)}>
                <CalendarClock aria-hidden="true" />
                Change time or details
              </MenuItem>
              <MenuItem onClick={() => ws.logLesson(lesson)}>
                <ClipboardCheck aria-hidden="true" />
                Log this lesson
              </MenuItem>
              {lesson.meetingUrl ? (
                <MenuLink href={lesson.meetingUrl} target="_blank" rel="noreferrer">
                  <Video aria-hidden="true" />
                  Open meeting link
                </MenuLink>
              ) : null}
              {wholeGroup ? (
                <MenuItem onClick={messageGroup}>
                  <Send aria-hidden="true" />
                  Send the link to the group
                </MenuItem>
              ) : null}
              <MenuItem onClick={() => ws.logLesson(lesson, "cancelled")}>
                <CircleSlash aria-hidden="true" />
                {wholeGroup ? "Cancel for everyone" : "Cancel lesson"}
              </MenuItem>
            </>
          )}
          {groupId && !onGroupPage ? (
            <MenuLink render={<Link href={groupHref(groupId)} />}>
              <Users aria-hidden="true" />
              <span>
                Open the <bdi>{lesson.group!.name}</bdi> group
              </span>
            </MenuLink>
          ) : null}
          {showStudent && !wholeGroup ? (
            <MenuLink render={<Link href={studentHref(lesson.studentId)} />}>
              <User aria-hidden="true" />
              <span>
                Open <bdi>{firstName(lesson.studentName)}</bdi>'s page
              </span>
            </MenuLink>
          ) : null}
          <MenuSeparator />
          <MenuItem danger onClick={() => setConfirming(true)}>
            <Trash2 aria-hidden="true" />
            {lesson.group && !wholeGroup ? `Take ${firstName(lesson.studentName)} out of it` : "Delete"}
          </MenuItem>
        </MenuContent>
      </Menu>

      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={
          lesson.group && !wholeGroup
            ? `Take ${firstName(lesson.studentName)} out of this group lesson?`
            : wholeGroup
              ? "Delete this group lesson?"
              : "Delete this lesson?"
        }
        confirmLabel={
          lesson.group && !wholeGroup
            ? lesson.inSeries ? "Only this one" : "Take out"
            : lesson.inSeries ? "Delete only this one" : "Delete lesson"
        }
        onConfirm={() => remove("one")}
        pending={pending}
        secondary={
          lesson.inSeries && !logged
            ? { label: "This and all following", onClick: () => remove("following") }
            : undefined
        }
      >
        <p>
          {lesson.studentName}, {lesson.dateLabel} at {lesson.time}.{" "}
          {lesson.group && !wholeGroup
            ? "The rest of the group keep it. Its notes and any charge for this student are removed."
            : wholeGroup
              ? logged
                ? "It is removed for every student in it, with its notes and charges, and the parents will no longer see it."
                : "It is removed for every student in it. To keep it on the record as cancelled, use Cancel for everyone instead."
              : logged
                ? "Its notes and any charge are removed with it, and the parent will no longer see it."
                : "To keep it on the record as cancelled, use Cancel lesson instead."}
        </p>
      </ConfirmDialog>
    </>
  );
}

/** The date block of a lesson in the "to log" queue. Pressing Done stamps it there and then. */
export function ToLogStamp({ lessonId, parts }: { lessonId: string; parts: Stamp }) {
  const stamped = useWorkspace().landing("lesson", lessonId) === "now";
  return <DateStamp parts={parts} tone={stamped ? "done" : "tolog"} land={stamped ? "now" : undefined} />;
}

/** The quick way through the "to log" queue: it happened, charge it, notes can follow. */
export function QuickDoneButton({ lesson }: { lesson: LessonLite }) {
  const ws = useWorkspace();
  const [pending, startTransition] = useTransition();
  return (
    <Button
      variant="secondary"
      size="sm"
      loading={pending}
      onClick={() =>
        startTransition(async () => {
          // The press is answered by the stamp itself. If saving fails it goes back to "to log".
          ws.stampNow(lesson.id);
          const result =
            lesson.members && lesson.group
              ? await markGroupLessonDone(lesson.group.sessionId)
              : await markLessonDone(lesson.id);
          if (!result.ok) {
            toast.error(result.error);
            return;
          }
          // "Add notes" opens the record as Done saved it: a student on a monthly fee was not
          // charged, so their box starts unticked and saving the notes does not charge them.
          const pays = (studentId: string) => ws.studentById(studentId)?.billing !== "month";
          const members = lesson.members?.map((m) => ({ ...m, status: "completed" as const, charged: pays(m.studentId) }));
          toast.success(lesson.members ? "Marked as done for everyone" : "Marked as done", {
            action: {
              label: "Add notes",
              onClick: () =>
                ws.logLesson({
                  ...lesson,
                  status: "completed",
                  charged: members ? members.some((m) => m.charged) : pays(lesson.studentId),
                  members: members ?? null,
                }),
            },
          });
        })
      }
    >
      Done
    </Button>
  );
}
