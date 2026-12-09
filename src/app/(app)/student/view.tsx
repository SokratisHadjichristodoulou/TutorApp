"use client";

import { ChevronLeft, ExternalLink, Mail, MessageCircle, Phone, Users } from "lucide-react";
import Link from "@/components/link";
import { Loaded } from "@/components/shell/loaded";
import { MaterialsPanel, toMaterialItem, toMaterialLesson } from "@/components/students/materials";
import { Statement } from "@/components/students/statement";
import { EditStudentButton, StudentMenu } from "@/components/students/student-actions";
import { StudentTabs, type StudentTab } from "@/components/students/student-tabs";
import { buttonClass } from "@/components/ui/button";
import { NotHere } from "@/components/shell/not-here";
import { EmptyState, PageSkeleton, Panel } from "@/components/ui/layout";
import { Stamped } from "@/components/ui/stamps";
import { StudentAvatar } from "@/components/ui/student";
import {
  CopyButton,
  InviteParentButton,
  InviteStudentButton,
  NewLessonButton,
  RecordPaymentButton,
  RemindButton,
} from "@/components/workspace/buttons";
import { LessonRow } from "@/components/workspace/lesson-row";
import { PaidUpStamp, Workspace } from "@/components/workspace/workspace";
import {
  getStudent,
  groupIndex,
  listParents,
  listStudents,
  studentLessons,
  studentMaterials,
  materialSets,
  studentTransactions,
} from "@/lib/data/queries";
import { statementLines } from "@/lib/data/statement";
import { parentOptions, toLessonLite, toStudentLites, workspaceData } from "@/lib/data/workspace";
import { buildLedger } from "@/lib/ledger";
import { groupHref } from "@/lib/links";
import { formatMoney } from "@/lib/money";
import { requireReadyTutor } from "@/lib/session";
import { firstName, whatsappUrl } from "@/lib/share";
import { addMonth, dayKey, fmtMinutes } from "@/lib/time";
import { isUuid } from "@/lib/tokens";
import { appOrigin } from "@/lib/urls";

const tabs: StudentTab[] = ["lessons", "materials", "payments", "details"];


async function loadStudent(query: URLSearchParams) {
  const tutor = await requireReadyTutor();
  const id = query.get("id") ?? "";
  const student = isUuid(id) ? await getStudent(tutor.userId, id) : undefined;
  if (!student) return <NotHere />;

  const now = new Date();
  const tz = tutor.timezone;
  const today = dayKey(now, tz);
  const [data, lessonRows, materialRows, lessonSets, txRows, everyone, parents, origin, groupNames] = await Promise.all([
    workspaceData(tutor, now),
    studentLessons(tutor.userId, student.id),
    studentMaterials(tutor.userId, student.id),
    materialSets(tutor.userId, { studentId: student.id }),
    studentTransactions(tutor.userId, student.id),
    listStudents(tutor.userId, true),
    listParents(tutor.userId),
    appOrigin(),
    groupIndex(tutor.userId),
  ]);
  const groups = data.groups.filter((g) => g.memberIds.includes(student.id));
  const groupMeeting = new Map(data.groups.map((g) => [g.id, g.meetingUrl]));

  // An archived student is not in the active list, but their page must still work.
  const active = everyone.filter((s) => !s.archivedAt || s.id === student.id);
  const lite = toStudentLites(active, parents, tutor, origin).find((s) => s.id === student.id)!;
  const workspace = data.students.some((s) => s.id === student.id)
    ? data
    : { ...data, students: [...data.students, lite] };

  const ledger = buildLedger(lessonRows, txRows);
  // A group lesson shows here as this student's own row, labelled with the group.
  const lessons = lessonRows.map((row) =>
    toLessonLite(
      { ...row, studentName: student.name, studentHue: student.hue },
      tutor,
      now,
      row.groupSessionId ? (row.groupId ? groupMeeting.get(row.groupId) : null) : lite.meetingUrl,
      groupNames,
    ),
  );
  const upcoming = lessons.filter((l) => l.status === "scheduled" && !l.ended).reverse();
  const past = lessons.filter((l) => !(l.status === "scheduled" && !l.ended));
  const nowMs = now.getTime();

  const materials = materialRows.map((m) => toMaterialItem(m, tz, today));
  const materialLessons = lessonSets.map((l) => toMaterialLesson(l, tz, today));

  const formValues = {
    id: student.id,
    name: student.name,
    subject: student.subject,
    parentId: lite.parentId,
    parentName: lite.parentName,
    parentEmail: lite.parentEmail,
    parentPhone: lite.parentPhone,
    rateCents: student.rateCents,
    lessonMinutes: student.lessonMinutes,
    meetingUrl: student.meetingUrl,
    notes: student.notes,
    billing: student.billing,
    monthlyCents: student.monthlyCents,
  };
  const monthly = student.billing === "month" && student.monthlyCents !== null;
  const nextFeeMonth = monthly
    ? new Intl.DateTimeFormat("en-GB", { month: "long", timeZone: "UTC" }).format(
        new Date(`${addMonth(student.billedThrough ?? `${today.slice(0, 7)}-01`, student.billedThrough ? 1 : 0)}T12:00:00Z`),
      )
    : null;
  const defaults = {
    currency: tutor.currency,
    rateCents: tutor.rateCents,
    lessonMinutes: tutor.lessonMinutes,
    parents: parentOptions(parents, everyone),
  };
  const studentFirst = firstName(student.name) || student.name;
  const parentFirst = firstName(lite.parentName);
  const requestedTab = (query.get("tab") ?? "lessons") as StudentTab;
  const initialTab = tabs.includes(requestedTab) ? requestedTab : "lessons";
  const balance = ledger.balanceCents;

  return (
    <Workspace key={student.id} data={workspace}>
      <Link
        href="/students"
        className="-ml-2 mb-3 inline-flex h-9 items-center gap-1 rounded-control px-2 font-semibold text-ink-2 select-none hover:text-ink active:text-ink pointer-coarse:relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-0 pointer-coarse:after:-inset-y-1"
      >
        <ChevronLeft className="size-4" aria-hidden="true" />
        Students
      </Link>

      <header className="mb-8 flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
        {/* This is the one place a student's name is always shown in full, so it wraps and is
            never cut. The avatar sits at the top so it does not drift beside a three-line name. */}
        <div className="flex min-w-0 items-start gap-4">
          <StudentAvatar name={student.name} hue={student.hue} size="lg" />
          <div className="min-w-0">
            <h1 dir="auto" className="text-left text-display font-bold">
              {student.name}
            </h1>
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-ink-2">
              {student.subject ? <span dir="auto">{student.subject}</span> : null}
              {groups.map((g) => (
                <Link
                  key={g.id}
                  href={groupHref(g.id)}
                  className="inline-flex items-center gap-1 rounded-control hover:text-ink hover:underline"
                >
                  <Users className="size-4" aria-hidden="true" />
                  <span dir="auto">{g.name}</span>
                </Link>
              ))}
              {student.archivedAt ? <Stamped tone="quiet">Archived</Stamped> : null}
              {balance > 0 ? (
                <span className="font-semibold text-due tabular-nums">Due {formatMoney(balance, tutor.currency)}</span>
              ) : balance < 0 ? (
                <span className="font-semibold text-upcoming tabular-nums">Credit {formatMoney(-balance, tutor.currency)}</span>
              ) : ledger.chargedCents > 0 ? (
                <PaidUpStamp studentId={student.id} />
              ) : null}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <NewLessonButton prefill={{ studentId: student.id }} />
          <StudentMenu
            student={formValues}
            defaults={defaults}
            archived={Boolean(student.archivedAt)}
            siblingNames={lite.siblingNames}
          />
        </div>
      </header>

      {/* Two invites, one for each reader: the student gets the materials, the parent gets the
          money. Each opens with a free account of that kind, and then only for that account. */}
      <section
        aria-label="Pages to share"
        className="card mb-8 py-1"
      >
        <div className="sep flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-3.5 sm:px-5">
          <div className="min-w-0 max-w-[58ch]">
            <h2 className="font-semibold">Student page</h2>
            <p className="text-ink-2">
              For <span dir="auto">{studentFirst}</span>: the materials you share, the homework, and
              a button to send work back. No money is shown. They open it with a free student account.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 max-sm:gap-1.5 max-sm:[&>*]:px-3">
            <InviteStudentButton studentId={student.id} variant="secondary" />
            <CopyButton text={lite.studentUrl} done="Link copied">
              Copy link
            </CopyButton>
            <a href={lite.studentUrl} target="_blank" rel="noreferrer" className={buttonClass({ variant: "ghost" })}>
              <ExternalLink className="size-4" aria-hidden="true" />
              Preview
            </a>
          </div>
        </div>
        {lite.parentUrl ? (
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-3.5 sm:px-5">
            <div className="min-w-0 max-w-[58ch]">
              <h2 className="font-semibold">Parent page</h2>
              <p className="text-ink-2">
                For {parentFirst ? <span dir="auto">{parentFirst}</span> : "the parent"}: what is
                due, what was paid, and the lesson record
                {lite.siblingNames.length > 0 ? (
                  <>
                    . One page for <span dir="auto">{[student.name, ...lite.siblingNames].join(" and ")}</span>.
                  </>
                ) : (
                  "."
                )}{" "}
                They open it with a free parent account.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 max-sm:gap-1.5 max-sm:[&>*]:px-3">
              <InviteParentButton studentId={student.id} variant="secondary" />
              <CopyButton text={lite.parentUrl} done="Link copied">
                Copy link
              </CopyButton>
              <a href={lite.parentUrl} target="_blank" rel="noreferrer" className={buttonClass({ variant: "ghost" })}>
                <ExternalLink className="size-4" aria-hidden="true" />
                Preview
              </a>
            </div>
          </div>
        ) : null}
      </section>

      <StudentTabs
        initial={initialTab}
        counts={{ materials: materials.length }}
        panels={{
          lessons: (
            <div className="flex flex-col gap-5">
              <Panel title="Coming up" flush>
                {upcoming.length > 0 ? (
                  <ul>
                    {upcoming.map((lesson) => (
                      <LessonRow key={lesson.id} lesson={lesson} showStudent={false} nowMs={nowMs} />
                    ))}
                  </ul>
                ) : (
                  <EmptyState
                    title="No lessons scheduled"
                    action={
                      <NewLessonButton variant="secondary" prefill={{ studentId: student.id }}>
                        Schedule a lesson
                      </NewLessonButton>
                    }
                  >
                    Add one lesson or a weekly slot. The student and the parent see it on their pages straight away.
                  </EmptyState>
                )}
              </Panel>
              {past.length > 0 ? (
                <Panel title="Record" flush>
                  <ul>
                    {past.map((lesson) => (
                      <LessonRow
                        key={lesson.id}
                        lesson={lesson}
                        showStudent={false}
                        nowMs={nowMs}
                        money={ledger.lessonState.get(lesson.id) ?? null}
                      />
                    ))}
                  </ul>
                </Panel>
              ) : null}
            </div>
          ),
          materials: <MaterialsPanel owner={{ studentId: student.id }} items={materials} lessons={materialLessons} />,
          payments: (
            <Panel
              flush
              title={
                balance > 0 ? (
                  <span>
                    <span className="text-due tabular-nums">{formatMoney(balance, tutor.currency)}</span> due
                  </span>
                ) : balance < 0 ? (
                  <span>
                    <span className="tabular-nums">{formatMoney(-balance, tutor.currency)}</span> in credit
                  </span>
                ) : (
                  "Nothing owed"
                )
              }
              action={
                <div className="flex flex-wrap items-center justify-end gap-2">
                  {balance > 0 ? (
                    <RemindButton
                      studentIds={[student.id]}
                      balanceCents={balance}
                      unpaidLessons={ledger.unpaidLessons}
                      unpaidMonths={ledger.unpaidMonths}
                      size="sm"
                    />
                  ) : null}
                  <RecordPaymentButton
                    size="sm"
                    variant="primary"
                    prefill={{ studentId: student.id, amountCents: Math.max(balance, 0) }}
                  />
                </div>
              }
            >
              <p className="sep px-4 pt-2 pb-3 text-ink-2 sm:px-5">
                {monthly ? (
                  <>
                    <span className="font-semibold text-ink">Monthly fee {formatMoney(student.monthlyCents!, tutor.currency)}</span>
                    , added at the start of each month. Next: {nextFeeMonth}. Lessons are only
                    charged when you tick "Charge for this lesson".
                  </>
                ) : (
                  <>
                    <span className="font-semibold text-ink">Charged per lesson</span> at{" "}
                    {formatMoney(lite.rateCents, tutor.currency)} an hour.
                  </>
                )}{" "}
                <EditStudentButton student={formValues} defaults={defaults} variant="link">
                  Change
                </EditStudentButton>
              </p>
              {ledger.lines.length > 0 ? (
                <Statement lines={statementLines(ledger, { timezone: tz, currency: tutor.currency, today })} />
              ) : (
                <EmptyState title="No charges or payments yet">
                  {monthly
                    ? "The monthly fee shows up here when it is added. Payments clear the oldest charges first."
                    : "Once you log a lesson, its price shows up here. Payments clear the oldest lessons first."}
                </EmptyState>
              )}
              <div className="relative px-2 pt-1 before:absolute before:top-0 before:right-0 before:left-4 before:h-px before:bg-line sm:px-3 sm:before:left-5">
                <RecordPaymentButton
                  variant="ghost"
                  size="sm"
                  prefill={{ studentId: student.id, kind: "charge" }}
                >
                  Add an extra charge
                </RecordPaymentButton>
              </div>
            </Panel>
          ),
          details: (
            <Panel title="Details" action={<EditStudentButton student={formValues} defaults={defaults} />}>
              <dl className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
                <div>
                  <dt className="text-meta font-semibold text-ink-2">Parent or guardian</dt>
                  <dd dir="auto" className="mt-1 text-left">
                    {lite.parentName ?? <span className="text-ink-3">Not added</span>}
                    {lite.siblingNames.length > 0 ? (
                      <span className="block text-ink-2">Also the parent of {lite.siblingNames.join(", ")}</span>
                    ) : null}
                  </dd>
                </div>
                <div>
                  <dt className="text-meta font-semibold text-ink-2">Contact</dt>
                  {/* The icons keep their size beside a long address that wraps, and under a
                      finger each link is tall enough to hit without catching its neighbour. */}
                  <dd className="mt-1 flex flex-col items-start gap-1 pointer-coarse:gap-0">
                    {lite.parentPhone ? (
                      <>
                        <a href={`tel:${lite.parentPhone.replace(/[^\d+]/g, "")}`} className="inline-flex items-start gap-2 underline pointer-coarse:py-2">
                          <Phone className="mt-[3px] size-4 shrink-0 text-ink-2" aria-hidden="true" />
                          {lite.parentPhone}
                        </a>
                        <a href={whatsappUrl(lite.parentPhone, "")} target="_blank" rel="noreferrer" className="inline-flex items-start gap-2 underline pointer-coarse:py-2">
                          <MessageCircle className="mt-[3px] size-4 shrink-0 text-ink-2" aria-hidden="true" />
                          Message on WhatsApp
                        </a>
                      </>
                    ) : null}
                    {lite.parentEmail ? (
                      <a href={`mailto:${lite.parentEmail}`} className="inline-flex items-start gap-2 underline pointer-coarse:py-2">
                        <Mail className="mt-[3px] size-4 shrink-0 text-ink-2" aria-hidden="true" />
                        {lite.parentEmail}
                      </a>
                    ) : null}
                    {!lite.parentPhone && !lite.parentEmail ? (
                      <span className="text-ink-3">Not added</span>
                    ) : null}
                  </dd>
                </div>
                <div>
                  <dt className="text-meta font-semibold text-ink-2">How you charge</dt>
                  <dd className="mt-1 tabular-nums">
                    {monthly ? (
                      <>
                        {formatMoney(student.monthlyCents!, tutor.currency)} a month
                        <span className="block text-ink-2">
                          Extra lessons {formatMoney(lite.rateCents, tutor.currency)} an hour
                          {student.rateCents === null ? " (your usual)" : ""}
                        </span>
                      </>
                    ) : (
                      <>
                        Per lesson, {formatMoney(lite.rateCents, tutor.currency)} an hour
                        {student.rateCents === null ? <span className="text-ink-3"> (your usual)</span> : null}
                      </>
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="text-meta font-semibold text-ink-2">Lesson length</dt>
                  <dd className="mt-1">
                    {fmtMinutes(lite.lessonMinutes)}
                    {student.lessonMinutes === null ? <span className="text-ink-3"> (your usual)</span> : null}
                  </dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-meta font-semibold text-ink-2">Meeting link</dt>
                  <dd className="mt-1">
                    {lite.meetingUrl ? (
                      <a href={lite.meetingUrl} target="_blank" rel="noreferrer" className="break-all underline">
                        {lite.meetingUrl}
                      </a>
                    ) : (
                      <span className="text-ink-3">Not added. Add yours in Settings or one for this student.</span>
                    )}
                  </dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-meta font-semibold text-ink-2">Private notes</dt>
                  <dd dir="auto" className="mt-1 max-w-[70ch] whitespace-pre-wrap">
                    {student.notes ?? <span className="text-ink-3">None. Only you ever see these.</span>}
                  </dd>
                </div>
              </dl>
            </Panel>
          ),
        }}
      />
    </Workspace>
  );
}

export default function StudentView() {
  return <Loaded load={loadStudent} fallback={<PageSkeleton rows={5} />} />;
}
