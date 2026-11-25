"use client";

import { ChevronRight } from "lucide-react";
import Link from "@/components/link";
import { Loaded } from "@/components/shell/loaded";
import { NewGroupButton, type GroupDefaults } from "@/components/groups/group-form";
import { AddStudentButton } from "@/components/students/student-form";
import { buttonClass } from "@/components/ui/button";
import { EmptyState, PageHeader, PageSkeleton } from "@/components/ui/layout";
import { Stamped } from "@/components/ui/stamps";
import { GroupAvatar, StudentAvatar } from "@/components/ui/student";
import {
  ledgersByStudent,
  lessonsBetween,
  listGroups,
  listParents,
  listStudents,
  type GroupWithMembers,
} from "@/lib/data/queries";
import { newEnquiries } from "@/lib/data/directory";
import { parentOptions } from "@/lib/data/workspace";
import type { Student } from "@/lib/db/schema";
import type { Ledger } from "@/lib/ledger";
import { groupHref, studentHref } from "@/lib/links";
import { formatMoney } from "@/lib/money";
import { requireReadyTutor } from "@/lib/session";
import { firstNames } from "@/lib/share";
import { dayKey, fmtDayRelative, fmtTime } from "@/lib/time";

function Balance({ ledger, currency }: { ledger?: Ledger; currency: string }) {
  const balance = ledger?.balanceCents ?? 0;
  if (balance > 0) return <Stamped tone="due">Due {formatMoney(balance, currency)}</Stamped>;
  if (balance < 0) return <Stamped tone="upcoming">Credit {formatMoney(-balance, currency)}</Stamped>;
  if (ledger && ledger.chargedCents > 0) return <Stamped tone="done">Paid up</Stamped>;
  return null;
}

function StudentRow({
  student,
  ledger,
  next,
  currency,
}: {
  student: Student;
  ledger?: Ledger;
  next?: string;
  currency: string;
}) {
  return (
    <li className="border-b border-line last:border-b-0">
      <Link
        href={studentHref(student.id)}
        className="flex items-center gap-3 px-4 py-3 transition-[background-color] duration-150 ease-out hover:bg-sunken active:bg-sunken sm:gap-4 sm:px-5"
      >
        <StudentAvatar name={student.name} hue={student.hue} />
        <span className="min-w-0 flex-1">
          {/* The name is how a student is found, so it may take a second line before it is cut:
              beside a long balance stamp one line leaves room for about ten letters on a phone. */}
          <span dir="auto" className="line-clamp-2 text-left font-semibold">
            {student.name}
          </span>
          <span dir="auto" className="block truncate text-left text-ink-2">
            {[student.subject, next ?? (student.archivedAt ? "Archived" : "Nothing scheduled")]
              .filter(Boolean)
              .join(" · ")}
          </span>
        </span>
        <Balance ledger={ledger} currency={currency} />
        <ChevronRight className="size-5 shrink-0 text-ink-3" aria-hidden="true" />
      </Link>
    </li>
  );
}

function GroupRow({ group, names, next }: { group: GroupWithMembers; names: string[]; next?: string }) {
  return (
    <li className="border-b border-line last:border-b-0">
      <Link
        href={groupHref(group.id)}
        className="flex items-center gap-3 px-4 py-3 transition-[background-color] duration-150 ease-out hover:bg-sunken active:bg-sunken sm:gap-4 sm:px-5"
      >
        <GroupAvatar hue={group.hue} />
        <span className="min-w-0 flex-1">
          <span dir="auto" className="line-clamp-2 text-left font-semibold">
            {group.name}
          </span>
          <span dir="auto" className="block truncate text-left text-ink-2">
            {[
              names.length === 0 ? "No students yet" : `${names.length} · ${firstNames(names)}`,
              next ?? "Nothing scheduled",
            ].join(" · ")}
          </span>
        </span>
        <ChevronRight className="size-5 shrink-0 text-ink-3" aria-hidden="true" />
      </Link>
    </li>
  );
}

async function loadStudents(query: URLSearchParams) {
  const tutor = await requireReadyTutor();
  const now = new Date();
  const today = dayKey(now, tutor.timezone);
  const horizon = new Date(now.getTime() + 60 * 86_400_000);

  const [all, parents, ledgers, coming, groups, requests] = await Promise.all([
    listStudents(tutor.userId, true),
    listParents(tutor.userId),
    ledgersByStudent(tutor.userId),
    lessonsBetween(tutor.userId, now, horizon),
    listGroups(tutor.userId),
    // People who wrote from the public page and may become students.
    newEnquiries(tutor.userId).catch(() => []),
  ]);

  const nextByStudent = new Map<string, string>();
  const nextByGroup = new Map<string, string>();
  for (const lesson of coming) {
    if (lesson.status !== "scheduled") continue;
    const label = `Next: ${fmtDayRelative(dayKey(lesson.startsAt, tutor.timezone), today)}, ${fmtTime(lesson.startsAt, tutor.timezone)}`;
    if (!nextByStudent.has(lesson.studentId)) nextByStudent.set(lesson.studentId, label);
    if (lesson.groupId && !nextByGroup.has(lesson.groupId)) nextByGroup.set(lesson.groupId, label);
  }

  const active = all.filter((s) => !s.archivedAt);
  const archived = all.filter((s) => s.archivedAt);
  const defaults = {
    currency: tutor.currency,
    rateCents: tutor.rateCents,
    lessonMinutes: tutor.lessonMinutes,
    parents: parentOptions(parents, all),
  };
  const groupDefaults: GroupDefaults = {
    currency: tutor.currency,
    lessonMinutes: tutor.lessonMinutes,
    students: active.map((s) => ({ id: s.id, name: s.name, hue: s.hue, subject: s.subject })),
  };
  const activeName = new Map(active.map((s) => [s.id, s.name]));

  return (
    <>
      <PageHeader
        title="Students"
        subtitle={
          active.length === 0
            ? "Nobody here yet."
            : `${active.length} ${active.length === 1 ? "student" : "students"}`
        }
        actions={
          <>
            {requests.length > 0 ? (
              <Link href="/requests" className={buttonClass({ variant: "secondary" })}>
                {requests.length === 1 ? "1 new request" : `${requests.length} new requests`}
              </Link>
            ) : null}
            <AddStudentButton defaults={defaults} autoOpen={query.get("new") === "1"} />
          </>
        }
      />

      {active.length === 0 ? (
        <div className="rounded-panel border border-line bg-surface">
          <EmptyState title="Add the first student you teach">
            You'll get a page for them with their lessons, files and payments, a private link for
            the student and one for the parent.
          </EmptyState>
        </div>
      ) : (
        <ul className="rounded-panel border border-line bg-surface">
          {active.map((student) => (
            <StudentRow
              key={student.id}
              student={student}
              ledger={ledgers.get(student.id)}
              next={nextByStudent.get(student.id)}
              currency={tutor.currency}
            />
          ))}
        </ul>
      )}

      {active.length > 0 ? (
        <section aria-labelledby="groups-heading" className="mt-8">
          <div className="mb-2 flex items-center justify-between gap-3">
            <h2 id="groups-heading" className="text-title font-bold">
              Groups
            </h2>
            {groups.length > 0 ? <NewGroupButton defaults={groupDefaults} size="sm" /> : null}
          </div>
          {groups.length > 0 ? (
            <ul className="rounded-panel border border-line bg-surface">
              {groups.map((group) => (
                <GroupRow
                  key={group.id}
                  group={group}
                  names={group.memberIds.flatMap((id) => activeName.get(id) ?? [])}
                  next={nextByGroup.get(group.id)}
                />
              ))}
            </ul>
          ) : (
            <div className="flex flex-wrap items-center gap-x-5 gap-y-3 rounded-panel border border-dashed border-line-strong px-4 py-4 sm:px-5">
              <p className="min-w-0 flex-1 basis-64 text-ink-2">
                Teach several students the same course? Put them in a group: you schedule each lesson
                once, the meeting link reaches every student's page, and each one pays the same.
              </p>
              <NewGroupButton defaults={groupDefaults} />
            </div>
          )}
        </section>
      ) : null}

      {archived.length > 0 ? (
        <details className="group mt-8">
          <summary className="flex w-fit cursor-pointer list-none items-center gap-1.5 rounded-control py-2 font-semibold text-ink-2 hover:text-ink [&::-webkit-details-marker]:hidden">
            <ChevronRight className="size-4 transition-[rotate] duration-150 ease-out group-open:rotate-90 motion-reduce:transition-none" aria-hidden="true" />
            Archived ({archived.length})
          </summary>
          <ul className="mt-2 rounded-panel border border-line bg-surface">
            {archived.map((student) => (
              <StudentRow
                key={student.id}
                student={student}
                ledger={ledgers.get(student.id)}
                currency={tutor.currency}
              />
            ))}
          </ul>
        </details>
      ) : null}
    </>
  );
}

export default function StudentsView() {
  return <Loaded load={loadStudents} fallback={<PageSkeleton rows={5} />} />;
}
