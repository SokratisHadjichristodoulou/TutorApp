"use client";

import { ChevronLeft, ChevronRight, Video } from "lucide-react";
import Link from "@/components/link";
import { GroupMenu, MessageGroupButton } from "@/components/groups/group-actions";
import { EditGroupButton, type GroupDefaults } from "@/components/groups/group-form";
import { Loaded } from "@/components/shell/loaded";
import { MaterialsPanel, type MaterialItem } from "@/components/students/materials";
import { NotHere } from "@/components/shell/not-here";
import { buttonClass } from "@/components/ui/button";
import { EmptyState, PageSkeleton, Panel } from "@/components/ui/layout";
import { GroupAvatar, StudentAvatar } from "@/components/ui/student";
import { NewLessonButton } from "@/components/workspace/buttons";
import { LessonRow } from "@/components/workspace/lesson-row";
import { Workspace } from "@/components/workspace/workspace";
import { byGroupLesson, groupLessons, groupMaterials, listGroups } from "@/lib/data/queries";
import { toLessonLite, workspaceData } from "@/lib/data/workspace";
import { studentHref } from "@/lib/links";
import { formatMoney } from "@/lib/money";
import { requireReadyTutor } from "@/lib/session";
import { dayKey, fmtDate, fmtMinutes } from "@/lib/time";
import { isUuid } from "@/lib/tokens";

async function loadGroup(query: URLSearchParams) {
  const tutor = await requireReadyTutor();
  const id = query.get("id") ?? "";
  if (!isUuid(id)) return <NotHere />;
  const now = new Date();
  const [data, groups, rows, materialRows] = await Promise.all([
    workspaceData(tutor, now),
    listGroups(tutor.userId),
    groupLessons(tutor.userId, id).then((found) => byGroupLesson(tutor.userId, found)),
    groupMaterials(tutor.userId, id),
  ]);
  const group = groups.find((g) => g.id === id);
  if (!group) return <NotHere />;

  const members = data.students.filter((s) => group.memberIds.includes(s.id));
  const meetingUrl = group.meetingUrl ?? tutor.meetingUrl;
  const lessons = rows.map((row) => toLessonLite(row, tutor, now, meetingUrl));
  const upcoming = lessons.filter((l) => l.status === "scheduled" && !l.ended).reverse();
  const past = lessons.filter((l) => !(l.status === "scheduled" && !l.ended));
  const next = upcoming[0] ?? null;
  const nowMs = now.getTime();
  const today = dayKey(now, tutor.timezone);
  const materials: MaterialItem[] = materialRows.map((m) => ({
    id: m.id,
    kind: m.kind,
    title: m.title,
    url: m.url,
    body: m.body,
    fileName: m.fileName,
    mimeType: m.mimeType,
    sizeBytes: m.sizeBytes,
    fromFamily: m.fromFamily,
    shared: m.shared,
    dateLabel: fmtDate(dayKey(m.createdAt, tutor.timezone), today),
  }));

  const formValues = {
    id: group.id,
    name: group.name,
    subject: group.subject,
    priceCents: group.priceCents,
    lessonMinutes: group.lessonMinutes,
    meetingUrl: group.meetingUrl,
    memberIds: members.map((s) => s.id),
  };
  const defaults: GroupDefaults = {
    currency: tutor.currency,
    lessonMinutes: tutor.lessonMinutes,
    students: data.students.map((s) => ({ id: s.id, name: s.name, hue: s.hue, subject: s.subject })),
  };

  return (
    <Workspace key={group.id} data={data}>
      <Link
        href="/students"
        className="-ml-2 mb-3 inline-flex h-9 items-center gap-1 rounded-control px-2 font-semibold text-ink-2 select-none hover:text-ink active:text-ink pointer-coarse:relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-0 pointer-coarse:after:-inset-y-1"
      >
        <ChevronLeft className="size-4" aria-hidden="true" />
        Students
      </Link>

      <header className="mb-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
        <div className="flex min-w-0 items-start gap-4">
          <GroupAvatar hue={group.hue} size="lg" />
          <div className="min-w-0">
            <h1 dir="auto" className="text-left text-display font-bold tracking-[-0.015em]">
              {group.name}
            </h1>
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-ink-2">
              {[
                group.subject,
                `${members.length} ${members.length === 1 ? "student" : "students"}`,
                `${formatMoney(group.priceCents, tutor.currency)} each per lesson`,
                fmtMinutes(group.lessonMinutes ?? tutor.lessonMinutes),
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <NewLessonButton prefill={{ groupId: group.id }}>New group lesson</NewLessonButton>
          <EditGroupButton group={formValues} defaults={defaults} />
          <GroupMenu groupId={group.id} groupName={group.name} next={next} upcomingCount={upcoming.length} />
        </div>
      </header>

      {/* The link is set once, here, and every student's page shows it: nobody needs it sent. */}
      <section aria-label="Meeting link" className="mb-7 rounded-panel border border-line bg-surface">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-4 sm:px-5">
          <div className="min-w-0 max-w-[60ch]">
            <h2 className="font-bold">Meeting link</h2>
            <p className="text-ink-2">
              {meetingUrl ? (
                <>
                  Every student in the group sees it as the Join button on their own page, for each of
                  the group's lessons. To tell everyone at once, send one message to the group's chat.
                </>
              ) : (
                <>Add a link with Edit group, and every student in the group gets a Join button on their page.</>
              )}
            </p>
            {meetingUrl ? (
              <p className="mt-1 truncate font-semibold" dir="ltr">
                {meetingUrl}
              </p>
            ) : null}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {meetingUrl ? (
              <a href={meetingUrl} target="_blank" rel="noreferrer" className={buttonClass({ variant: "ghost" })}>
                <Video className="size-4" aria-hidden="true" />
                Open
              </a>
            ) : null}
            <MessageGroupButton groupName={group.name} next={next} />
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <div className="flex min-w-0 flex-col gap-5">
          <Panel title="Coming up" flush>
            {upcoming.length > 0 ? (
              <ul>
                {upcoming.map((lesson) => (
                  <LessonRow key={lesson.id} lesson={lesson} showStudent={false} onGroupPage nowMs={nowMs} />
                ))}
              </ul>
            ) : (
              <EmptyState
                title="No group lessons scheduled"
                action={
                  <NewLessonButton variant="secondary" prefill={{ groupId: group.id }}>
                    Schedule a group lesson
                  </NewLessonButton>
                }
              >
                One lesson or a weekly slot, for everyone in the group at once. Each student and parent sees
                it on their own page straight away.
              </EmptyState>
            )}
          </Panel>
          {/* Shared once, here; every student in the group finds it on their own page. */}
          <section aria-labelledby="group-materials-heading" className="flex flex-col gap-2">
            <h2 id="group-materials-heading" className="text-lead font-bold">
              Materials
            </h2>
            <MaterialsPanel owner={{ groupId: group.id }} items={materials} />
          </section>
          {past.length > 0 ? (
            <Panel title="Record" flush>
              <ul>
                {past.map((lesson) => (
                  <LessonRow key={lesson.id} lesson={lesson} showStudent={false} onGroupPage nowMs={nowMs} />
                ))}
              </ul>
            </Panel>
          ) : null}
        </div>

        <Panel title="Students" flush>
          {members.length > 0 ? (
            <ul>
              {members.map((student) => (
                <li key={student.id} className="border-b border-line last:border-b-0">
                  <Link
                    href={studentHref(student.id)}
                    className="flex items-center gap-3 px-4 py-3 transition-[background-color] duration-150 ease-out hover:bg-sunken active:bg-sunken sm:px-5"
                  >
                    <StudentAvatar name={student.name} hue={student.hue} size="sm" />
                    <span className="min-w-0 flex-1">
                      <span dir="auto" className="block truncate text-left font-semibold">
                        {student.name}
                      </span>
                      {student.parentName ? (
                        <span dir="auto" className="block truncate text-left text-ink-2">
                          Parent: {student.parentName}
                        </span>
                      ) : null}
                    </span>
                    <ChevronRight className="size-5 shrink-0 text-ink-3" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title="No students in this group">Add them with Edit group.</EmptyState>
          )}
        </Panel>
      </div>
    </Workspace>
  );
}

export default function GroupView() {
  return <Loaded load={loadGroup} fallback={<PageSkeleton rows={4} />} />;
}
