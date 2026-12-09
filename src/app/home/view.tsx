"use client";

import { CalendarPlus, ChevronRight, ExternalLink, LogOut, MoreHorizontal, Search, Trash2, Video } from "lucide-react";
import { useState, useTransition, type ReactNode } from "react";
import { toast } from "sonner";
import Link from "@/components/link";
import { Wordmark } from "@/components/logo";
import { FamilyInvites, ParentFamily, StudentParents } from "@/components/portal/family";
import { StudentGroups } from "@/components/portal/student-groups";
import { StudentMaterials, shelfItem } from "@/components/portal/student-materials";
import { AutoRefresh } from "@/components/shell/auto-refresh";
import { Loaded } from "@/components/shell/loaded";
import { Button, IconButton, buttonClass } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/layout";
import { Menu, MenuContent, MenuItem, MenuLink, MenuTrigger } from "@/components/ui/menu";
import { Stamped } from "@/components/ui/stamps";
import { StudentDot } from "@/components/ui/student";
import { removeParentPage, removeStudentPage } from "@/lib/actions/accounts";
import { signOut } from "@/lib/actions/settings";
import {
  parentHome,
  studentHome,
  type FamilyChild,
  type FamilyInvite,
  type HomeStudentPage,
  type MemberRequest,
} from "@/lib/data/portal";
import { summarizeHome, summarizeStudentHome, type CalendarEntry, type HomeSummary, type HomeTutor } from "@/lib/home";
import { formatMoney } from "@/lib/money";
import { requireMember, type Member } from "@/lib/session";
import { firstName, firstNames, owedFor } from "@/lib/share";
import { addDays, dayKey, fmtCountdown, fmtDayLong, fmtDayShort, fmtTimeRange } from "@/lib/time";

/**
 * Home for a parent's or a student's account, from every tutor's page they added ("Add to my
 * account" on the page a tutor sent). A parent sees what each tutor is owed, the lessons coming up
 * and each child's homework. A student sees each tutor's next lesson to join, their homework, and
 * each tutor's materials and groups, where they also send work in; never money. The records stay
 * with each tutor; this page reads them through the Worker, for the pages it added and nothing else.
 */
async function loadHome() {
  const member = await requireMember();
  if (member.kind === "student") {
    const home = await studentHome();
    return (
      <MemberFrame member={member} requests={home?.requests ?? []}>
        <StudentHome pages={home?.pages ?? []} lapsed={home?.lapsed ?? 0} />
        <StudentParents parents={home?.parents ?? []} studentName={member.name} />
      </MemberFrame>
    );
  }
  const home = await parentHome();
  const summary = summarizeHome(home?.pages ?? [], new Date());
  return (
    <MemberFrame member={member} requests={home?.requests ?? []}>
      <ParentHome
        summary={summary}
        lapsed={home?.lapsed ?? 0}
        family={home?.children ?? []}
        invites={home?.invites ?? []}
        email={member.email}
      />
    </MemberFrame>
  );
}

function MemberFrame({ member, requests, children }: { member: Member; requests: MemberRequest[]; children: ReactNode }) {
  const parent = member.kind === "parent";
  return (
    <>
      <header className="pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex min-h-14 max-w-2xl items-center justify-between gap-4 px-4 pt-2 sm:px-6 sm:pt-4">
          <Wordmark className="text-lead" />
          <div className="flex min-w-0 items-center gap-1">
            <span className="hidden truncate text-meta text-ink-2 sm:block">{member.email}</span>
            <Button variant="ghost" size="sm" icon={<LogOut className="size-4" aria-hidden="true" />} onClick={() => signOut()}>
              Sign out
            </Button>
          </div>
        </div>
      </header>
      <main className="mx-auto flex max-w-2xl flex-col gap-6 px-4 pt-6 pb-[calc(2.5rem+env(safe-area-inset-bottom))] sm:px-6">
        <div>
          <h1 dir="auto" className="text-display font-bold">
            Hello, {firstName(member.name) || member.name}
          </h1>
          <p className="mt-1 text-lead text-ink-2">
            {parent ? "Your children's lessons, from every tutor, in one place." : "Your lessons, from every tutor, in one place."}
          </p>
        </div>
        {children}
        {requests.length > 0 ? <RequestsSent requests={requests} /> : null}
        <section aria-labelledby="find-heading" className="card flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-5 py-5">
          <div className="min-w-0 max-w-[46ch]">
            <h2 id="find-heading" className="text-lead font-bold">
              Looking for a tutor?
            </h2>
            <p className="mt-1 text-ink-2">Search tutors by subject, level or course, and write to the one that fits.</p>
          </div>
          <Link href="/find" className={buttonClass({ variant: "secondary" })}>
            <Search className="size-4" aria-hidden="true" />
            Find a tutor
          </Link>
        </section>
      </main>
    </>
  );
}

const ANSWER: Record<MemberRequest["answer"], { label: string; tone: "done" | "upcoming" | "quiet" }> = {
  added: { label: "Added", tone: "done" },
  waiting: { label: "Waiting", tone: "upcoming" },
  declined: { label: "Declined", tone: "quiet" },
};

/**
 * The requests this account sent from tutors' pages, and what came of each. A tutor who adds one
 * as a student puts their page on this home at the same moment.
 */
function RequestsSent({ requests }: { requests: MemberRequest[] }) {
  const tz = here();
  const today = dayKey(new Date(), tz);
  return (
    <section aria-labelledby="requests-heading" className="card">
      <h2 id="requests-heading" className="px-4 pt-4 pb-1 text-lead font-bold sm:px-5">
        Requests you sent
      </h2>
      <ul>
        {requests.map((request) => (
          <li key={request.id} aria-label={`Request to ${request.tutor}`} className="sep flex items-center gap-3 px-4 py-3 sm:px-5">
            <div className="min-w-0 flex-1">
              <p dir="auto" className="text-left font-semibold">
                {request.slug ? (
                  <Link href={`/t/${request.slug}`} className="underline decoration-line underline-offset-2">
                    {request.tutor}
                  </Link>
                ) : (
                  request.tutor
                )}
                <span className="font-normal text-ink-2">
                  {request.course ? ` · ${request.course}` : ""}
                  {request.child ? ` · for ${request.child}` : ""}
                </span>
              </p>
              <p className="text-meta text-ink-2">
                Sent {fmtDayShort(dayKey(request.sentAt, tz), today)}
                {request.answer === "added" ? ". Their page is on this home." : null}
              </p>
            </div>
            <Stamped tone={ANSWER[request.answer].tone}>{ANSWER[request.answer].label}</Stamped>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** A tutor sent a new link since the page was added: it no longer counts until added again. */
function LapsedNote({ count }: { count: number }) {
  return (
    <p role="status" className="rounded-panel border border-warn-line bg-warn-soft px-4 py-3 text-warn">
      {count === 1 ? "One tutor has" : `${count} tutors have`} sent you a new link since you added their page. Open the
      new link and choose Add to my account again.
    </p>
  );
}

function AddFirstTutor({ whose }: { whose: string }) {
  return (
    <section aria-labelledby="start-heading" className="card px-5 py-5">
      <h2 id="start-heading" className="text-lead font-bold">
        Add your first tutor
      </h2>
      <p className="mt-1 max-w-[60ch] text-ink-2">
        Each tutor sends you an invite link to {whose}. Open it while you are signed in to this account, and that
        tutor appears here, side by side with the others.
      </p>
    </section>
  );
}

/** Times on the home page are the viewer's own: the tutors may be in different time zones. */
const here = () => Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";

function ParentHome({
  summary,
  lapsed,
  family,
  invites,
  email,
}: {
  summary: HomeSummary;
  lapsed: number;
  family: FamilyChild[];
  invites: FamilyInvite[];
  email: string;
}) {
  const tz = here();
  const today = dayKey(new Date(), tz);
  const { tutors, children, calendar } = summary;

  return (
    <>
      <FamilyInvites invites={invites} />
      {lapsed > 0 ? <LapsedNote count={lapsed} /> : null}

      {tutors.length === 0 ? (
        <>
          <AddFirstTutor whose="your children's page" />
          <ParentFamily family={family} email={email} />
        </>
      ) : (
        <>
          <section aria-labelledby="pay-heading" className="card">
            <h2 id="pay-heading" className="px-4 pt-4 pb-1 text-lead font-bold sm:px-5">
              To pay
            </h2>
            <ul>
              {tutors.map((tutor) => (
                <TutorRow key={`${tutor.token ?? tutor.childName}-${tutor.tutorName}`} tutor={tutor} />
              ))}
            </ul>
          </section>

          <HomeCalendar entries={calendar} />

          <ParentFamily family={family} email={email} />

          {children.map((child) => (
            <section key={child.name} aria-label={child.name} className="card">
              <h2 dir="auto" className="flex items-center gap-2.5 px-4 pt-4 pb-1 text-left text-lead font-bold sm:px-5">
                <StudentDot hue={child.hue} />
                {child.name}
              </h2>
              <ul>
                {child.tutors.map((entry, index) => (
                  <li key={`${entry.token ?? "child"}-${entry.tutorName}-${index}`} className="sep px-4 py-3 sm:px-5">
                    <div className="flex items-baseline justify-between gap-3">
                      <p dir="auto" className="min-w-0 text-left font-semibold">
                        {entry.subject ?? "Lessons"} <span className="font-normal text-ink-2">with {entry.tutorName}</span>
                      </p>
                      {entry.token ? (
                        <a href={`/p/${entry.token}`} className="inline-flex shrink-0 items-center gap-0.5 text-meta font-semibold text-primary">
                          Record
                          <ChevronRight className="size-4" aria-hidden="true" />
                        </a>
                      ) : null}
                    </div>
                    {entry.homework ? (
                      <p dir="auto" className="mt-1 text-left whitespace-pre-wrap">
                        <span className="text-meta font-semibold text-ink-2">
                          Homework, {fmtDayShort(dayKey(entry.homework.setAt, tz), today)}:{" "}
                        </span>
                        {entry.homework.text}
                      </p>
                    ) : null}
                    <p className="mt-1 text-meta text-ink-2 tabular-nums">
                      {[
                        entry.last
                          ? `Last lesson ${fmtDayShort(dayKey(entry.last.at, tz), today)}${entry.last.topic ? `: ${entry.last.topic}` : ""}`
                          : "No lessons yet",
                        entry.next ? `next ${fmtDayShort(dayKey(entry.next, tz), today)}` : null,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </>
      )}
    </>
  );
}

/** One tutor: what they are owed, how to pay, the full page, and taking it off the account. */
function TutorRow({ tutor }: { tutor: HomeTutor }) {
  const [removing, setRemoving] = useState(false);
  const [pending, startTransition] = useTransition();
  const money = (cents: number) => formatMoney(cents, tutor.currency);
  const owed = owedFor(tutor.unpaidLessons, tutor.unpaidMonths);
  const tutorFirst = firstName(tutor.tutorName) || tutor.tutorName;

  return (
    <li aria-label={tutor.tutorName} className="sep px-4 py-3 sm:px-5">
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <p dir="auto" className="truncate text-left font-semibold">
            {tutor.tutorName}
          </p>
          <p dir="auto" className="truncate text-left text-ink-2">
            {firstNames(tutor.childNames)}
          </p>
          {tutor.childName ? (
            <p dir="auto" className="text-left text-meta text-ink-3">
              Shared by {firstName(tutor.childName) || tutor.childName}
            </p>
          ) : null}
        </div>
        <div className="shrink-0 text-right">
          {tutor.dueCents > 0 ? (
            <>
              <p className="font-bold text-due tabular-nums">{money(tutor.dueCents)}</p>
              {owed ? <p className="text-meta text-ink-2">{owed} unpaid</p> : null}
            </>
          ) : tutor.creditCents > 0 ? (
            <p className="text-upcoming tabular-nums">{money(tutor.creditCents)} credit</p>
          ) : tutor.everCharged ? (
            <Stamped tone="done">All paid</Stamped>
          ) : (
            <p className="text-ink-2">Nothing yet</p>
          )}
        </div>
        {/* A page the parent added can be taken off; a child's shared records go with the child. */}
        {tutor.token ? (
          <Menu>
            <MenuTrigger
              render={
                <IconButton label={`More for ${tutor.tutorName}`}>
                  <MoreHorizontal className="size-5" aria-hidden="true" />
                </IconButton>
              }
            />
            <MenuContent>
              <MenuItem danger onClick={() => setRemoving(true)}>
                <Trash2 aria-hidden="true" />
                Remove from my account
              </MenuItem>
            </MenuContent>
          </Menu>
        ) : null}
      </div>
      {tutor.dueCents > 0 && tutor.paymentNote ? (
        <div className="mt-2 rounded-[12px] bg-sunken/70 px-3.5 py-2.5">
          <p className="text-meta font-semibold text-ink-2">How to pay {tutorFirst}</p>
          <p dir="auto" className="text-left whitespace-pre-wrap">
            {tutor.paymentNote}
          </p>
        </div>
      ) : null}
      {tutor.token ? (
        <a href={`/p/${tutor.token}`} className="mt-2 inline-flex items-center gap-0.5 font-semibold text-primary">
          Statement and messages
          <ChevronRight className="size-4" aria-hidden="true" />
        </a>
      ) : null}
      <ConfirmDialog
        open={removing}
        onOpenChange={setRemoving}
        title={`Remove ${tutor.tutorName}?`}
        confirmLabel="Remove"
        pending={pending}
        onConfirm={() =>
          startTransition(async () => {
            const result = await removeParentPage(tutor.parentId);
            if (!result.ok) return void toast.error(result.error);
            setRemoving(false);
            toast.success(`${tutor.tutorName} is off your account`);
          })
        }
      >
        <p>
          {tutorFirst}&apos;s page leaves your home page. The link {tutorFirst} sent still opens it, and you can add it
          again from there.
        </p>
      </ConfirmDialog>
    </li>
  );
}

/**
 * A student's home: the next lesson with each tutor, ready to join, the latest homework from each,
 * then each tutor's groups and shelf, where work is sent in as on the tutor's own page.
 */
function StudentHome({ pages, lapsed }: { pages: HomeStudentPage[]; lapsed: number }) {
  const tz = here();
  const now = new Date();
  const today = dayKey(now, tz);
  const summary = summarizeStudentHome(pages, now);
  // Only keep the page ticking when a lesson is close, as the student page does.
  const lessonSoon = summary.calendar.some((l) => l.startsAt.getTime() - now.getTime() <= 2 * 3_600_000);

  return (
    <>
      {lessonSoon ? <AutoRefresh /> : null}
      {lapsed > 0 ? <LapsedNote count={lapsed} /> : null}

      {pages.length === 0 ? (
        <AddFirstTutor whose="your lessons, homework and materials" />
      ) : (
        <>
          <HomeCalendar entries={summary.calendar} />

          {summary.homework.length > 0 ? (
            <section aria-labelledby="homework-heading" className="card">
              <h2 id="homework-heading" className="px-4 pt-4 pb-1 text-lead font-bold sm:px-5">
                Homework
              </h2>
              <ul>
                {summary.homework.map((set) => (
                  <li key={set.token} className="sep px-4 py-3 sm:px-5">
                    <p className="text-meta font-semibold text-ink-2">
                      From {firstName(set.tutorName) || set.tutorName}, set {fmtDayShort(dayKey(set.setAt, tz), today)}
                    </p>
                    <p dir="auto" className="mt-0.5 text-left whitespace-pre-wrap">
                      {set.text}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {summary.pages.map((page) => (
            <TutorShelf key={page.token} page={page} tz={tz} now={now} />
          ))}
        </>
      )}
    </>
  );
}

/**
 * Every tutor's lessons for the next four weeks, by day, each saying whose it is: the tutor, and
 * on a parent's home the child. On a student's home a lesson today has its Join button, which
 * turns green 15 minutes before.
 */
function HomeCalendar({ entries }: { entries: CalendarEntry[] }) {
  const tz = here();
  const now = new Date();
  const today = dayKey(now, tz);
  const tomorrow = addDays(today, 1);
  const yesterday = addDays(today, -1);
  const days: { day: string; entries: CalendarEntry[] }[] = [];
  for (const entry of entries) {
    const day = dayKey(entry.startsAt, tz);
    const last = days[days.length - 1];
    if (last && last.day === day) last.entries.push(entry);
    else days.push({ day, entries: [entry] });
  }
  const label = (day: string) =>
    day === today ? "Today" : day === tomorrow ? "Tomorrow" : day === yesterday ? "Yesterday" : fmtDayLong(day, today);

  return (
    <section aria-labelledby="calendar-heading" className="card overflow-clip">
      <h2 id="calendar-heading" className="px-4 pt-4 pb-2 text-lead font-bold sm:px-5">
        Calendar
      </h2>
      {days.length === 0 ? (
        <p className="px-4 pb-4 text-ink-2 sm:px-5">No lessons booked in the next four weeks.</p>
      ) : (
        days.map(({ day, entries: onDay }) => (
          <section key={day} aria-label={label(day)}>
            <h3 className="sep bg-ground px-4 py-1.5 text-meta font-semibold text-ink-2 [--sep-inset:0] sm:px-5">
              {label(day)}
            </h3>
            <ul>
              {onDay.map((entry) => {
                const isToday = day === today;
                const countdown = isToday ? fmtCountdown(entry.startsAt, entry.minutes, now) : null;
                const joinNow = entry.startsAt.getTime() - now.getTime() <= 15 * 60_000;
                return (
                  <li
                    key={entry.key}
                    aria-label={`${entry.child ? `${entry.child}, ` : ""}${entry.what ?? "Lesson"} with ${entry.tutorName}`}
                    className="sep flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3 sm:px-5"
                  >
                    <div className="min-w-0 flex-1 basis-48">
                      <p dir="auto" className="flex items-center gap-2 text-left font-semibold">
                        {entry.child ? <StudentDot hue={entry.hue ?? 0} /> : null}
                        <span className="min-w-0">
                          {entry.child ? `${entry.child} · ` : ""}
                          {entry.what ?? "Lesson"}
                          <span className="font-normal text-ink-2"> with {entry.tutorName}</span>
                        </span>
                      </p>
                      <p className="text-ink-2 tabular-nums">
                        {fmtTimeRange(entry.startsAt, entry.minutes, tz)}
                        {countdown ? <span className="font-semibold text-upcoming"> · {countdown}</span> : null}
                      </p>
                    </div>
                    {entry.money ? <LessonCost money={entry.money} /> : null}
                    {isToday && entry.link ? (
                      <a
                        href={entry.link}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={`Join the lesson with ${entry.tutorName}`}
                        className={buttonClass({ variant: joinNow ? "join" : "secondary", className: "w-full sm:w-auto" })}
                      >
                        <Video className="size-4" aria-hidden="true" />
                        Join
                      </a>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </section>
        ))
      )}
    </section>
  );
}

/** What a lesson on a parent's calendar costs: its price, whether it is paid, or a monthly fee. */
function LessonCost({ money }: { money: NonNullable<CalendarEntry["money"]> }) {
  if (money.kind === "monthly") return <span className="text-meta text-ink-2">Monthly fee</span>;
  const amount = formatMoney(money.cents, money.currency);
  if (money.kind === "price") return <span className="text-ink-2 tabular-nums">{amount}</span>;
  if (money.state === "paid") return <Stamped tone="done">Paid {amount}</Stamped>;
  if (money.state === "part") return <Stamped tone="due">Part paid</Stamped>;
  return <Stamped tone="due">Due {amount}</Stamped>;
}

/** One tutor's groups and shelf, with their page in full, their calendar, and taking it off the account. */
function TutorShelf({ page, tz, now }: { page: HomeStudentPage; tz: string; now: Date }) {
  const [removing, setRemoving] = useState(false);
  const [pending, startTransition] = useTransition();
  const tutorFirst = firstName(page.tutor.name) || page.tutor.name;
  const today = dayKey(now, tz);
  const items = page.materials.map((m) => shelfItem(m, tz, today));
  const headingId = `tutor-${page.studentId}`;

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-2.5">
      <div className="flex min-h-9 items-center justify-between gap-3">
        <h2 id={headingId} dir="auto" className="min-w-0 text-left text-lead font-[650]">
          {page.student.subject ?? "Lessons"} <span className="font-normal text-ink-2">with {page.tutor.name}</span>
        </h2>
        <Menu>
          <MenuTrigger
            render={
              <IconButton label={`More for ${page.tutor.name}`}>
                <MoreHorizontal className="size-5" aria-hidden="true" />
              </IconButton>
            }
          />
          <MenuContent align="end">
            <MenuLink href={`/s/${page.token}`}>
              <ExternalLink aria-hidden="true" />
              Open {tutorFirst}&apos;s page
            </MenuLink>
            <MenuLink href={`/cal/${page.token}.ics`}>
              <CalendarPlus aria-hidden="true" />
              Add the lessons to your calendar
            </MenuLink>
            <MenuItem danger onClick={() => setRemoving(true)}>
              <Trash2 aria-hidden="true" />
              Remove from my account
            </MenuItem>
          </MenuContent>
        </Menu>
      </div>
      {page.groups.length > 0 ? (
        <StudentGroups
          page={page}
          token={page.token}
          tutorFirst={tutorFirst}
          tz={tz}
          now={now}
          label={page.groups.length === 1 ? `Your group with ${tutorFirst}` : `Your groups with ${tutorFirst}`}
        />
      ) : null}
      <div className="card overflow-clip">
        <StudentMaterials token={page.token} tutorFirstName={tutorFirst} items={items} />
      </div>
      <ConfirmDialog
        open={removing}
        onOpenChange={setRemoving}
        title={`Remove ${page.tutor.name}?`}
        confirmLabel="Remove"
        pending={pending}
        onConfirm={() =>
          startTransition(async () => {
            const result = await removeStudentPage(page.studentId);
            if (!result.ok) return void toast.error(result.error);
            setRemoving(false);
            toast.success(`${page.tutor.name} is off your account`);
          })
        }
      >
        <p>
          {tutorFirst}&apos;s page leaves your home page. The link {tutorFirst} sent still opens it, and you can add it
          again from there.
        </p>
      </ConfirmDialog>
    </section>
  );
}

function HomeSkeleton() {
  return (
    <div role="status" aria-label="Loading" className="mx-auto flex max-w-2xl flex-col gap-6 px-4 pt-20 sm:px-6">
      <Skeleton className="h-8 w-56" />
      <Skeleton className="h-32 w-full" />
      <Skeleton className="h-24 w-full" />
    </div>
  );
}

export default function HomeView() {
  return <Loaded load={loadHome} fallback={<HomeSkeleton />} />;
}
