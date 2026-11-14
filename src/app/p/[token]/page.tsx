import { CalendarPlus, Download, FileText, Image as ImageIcon, Link2, StickyNote, Video } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { LogoMark } from "@/components/logo";
import { FamilyUpload } from "@/components/portal/family-upload";
import { AutoRefresh } from "@/components/shell/auto-refresh";
import { Statement } from "@/components/students/statement";
import { buttonClass } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/layout";
import { DateStamp, MoneyStamp, Stamped, StatusStamp, lessonTone } from "@/components/ui/stamps";
import { fileKind, readableSize } from "@/components/upload";
import { portalByToken } from "@/lib/data/queries";
import { statementLines } from "@/lib/data/statement";
import { buildLedger } from "@/lib/ledger";
import { formatMoney } from "@/lib/money";
import { firstName } from "@/lib/share";
import {
  dayKey,
  fmtCountdown,
  fmtDayLong,
  fmtDayShort,
  fmtTimeRange,
  stampParts,
  zoneCity,
} from "@/lib/time";

export const metadata: Metadata = {
  title: "Lessons",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

function Section({ title, children, aside }: { title: string; children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <section className="rounded-panel border border-line bg-surface">
      <div className="flex min-h-14 items-center justify-between gap-3 border-b border-line px-4 py-2 sm:px-5">
        <h2 className="text-lead font-bold">{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

async function Family({ params }: Pick<PageProps<"/p/[token]">, "params">) {
  const { token } = await params;
  const portal = await portalByToken(token);
  if (!portal) notFound();

  const { student, tutor } = portal;
  const now = new Date();
  const tz = tutor.timezone;
  const today = dayKey(now, tz);
  const nowMs = now.getTime();
  const endOf = (l: (typeof portal.lessons)[number]) => l.startsAt.getTime() + l.minutes * 60_000;

  const upcoming = portal.lessons
    .filter((l) => l.status === "scheduled" && endOf(l) > nowMs)
    .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
  const next = upcoming[0];
  const later = upcoming.slice(1, 6);
  const record = portal.lessons.filter((l) => l.status !== "scheduled");
  const latestHomework = record.find((l) => l.status === "completed" && l.homework);

  const ledger = buildLedger(portal.lessons, portal.transactions);
  const balance = ledger.balanceCents;
  const meetingUrl = (l: (typeof portal.lessons)[number]) =>
    l.meetingUrl ?? student.meetingUrl ?? tutor.meetingUrl;
  const nextLink = next ? meetingUrl(next) : null;
  const countdown = next ? fmtCountdown(next.startsAt, next.minutes, now) : null;
  const joinNow = Boolean(next && nextLink && next.startsAt.getTime() - nowMs <= 15 * 60_000);
  const tutorFirst = firstName(tutor.name);
  const studentFirst = firstName(student.name);

  return (
    <>
      <AutoRefresh />
      <header className="bg-rail pt-[env(safe-area-inset-top)] text-rail-ink">
        <div className="mx-auto max-w-2xl px-4 pt-6 pb-7 sm:px-6">
          <p className="flex items-center gap-2 text-rail-ink-2">
            <LogoMark className="size-5" />
            Lessons with {tutor.name}
          </p>
          <h1 className="mt-3 text-display font-bold tracking-[-0.015em]">{student.name}</h1>
          {student.subject ? <p className="mt-0.5 text-rail-ink-2">{student.subject}</p> : null}
        </div>
      </header>

      <main className="mx-auto flex max-w-2xl flex-col gap-5 px-4 py-6 sm:px-6">
        <Section title="Next lesson">
          {next ? (
            <div className="p-4 sm:p-5">
              <div className="flex items-center gap-4">
                <DateStamp parts={stampParts(next.startsAt, tz)} tone="upcoming" />
                <div className="min-w-0">
                  <p className="text-lead font-bold">{fmtDayLong(dayKey(next.startsAt, tz), today)}</p>
                  <p className="text-ink-2 tabular-nums">
                    {fmtTimeRange(next.startsAt, next.minutes, tz)}
                    {countdown ? <span className="font-semibold text-upcoming"> · {countdown}</span> : null}
                  </p>
                </div>
              </div>
              {next.topic ? <p className="mt-3 text-ink-2">Planned: {next.topic}</p> : null}
              <div className="mt-4 flex flex-wrap gap-2">
                {nextLink ? (
                  <a
                    href={nextLink}
                    target="_blank"
                    rel="noreferrer"
                    className={buttonClass({ variant: joinNow ? "join" : "secondary", size: "lg" })}
                  >
                    <Video className="size-5" aria-hidden="true" />
                    Join the lesson
                  </a>
                ) : null}
                <a href={`/cal/${token}.ics`} className={buttonClass({ variant: "ghost", size: "lg" })}>
                  <CalendarPlus className="size-5" aria-hidden="true" />
                  Add to calendar
                </a>
              </div>
              {!nextLink ? (
                <p className="mt-3 text-ink-2">{tutorFirst} will send the meeting link before the lesson.</p>
              ) : null}
            </div>
          ) : (
            <p className="p-4 text-ink-2 sm:p-5">
              No lesson is scheduled yet. When {tutorFirst} adds one it appears here.
            </p>
          )}
          {later.length > 0 ? (
            <ul className="border-t border-line">
              {later.map((lesson) => (
                <li
                  key={lesson.id}
                  className="flex items-center justify-between gap-3 border-b border-line px-4 py-2.5 last:border-b-0 sm:px-5"
                >
                  <span>{fmtDayLong(dayKey(lesson.startsAt, tz), today)}</span>
                  <span className="text-ink-2 tabular-nums">{fmtTimeRange(lesson.startsAt, lesson.minutes, tz)}</span>
                </li>
              ))}
            </ul>
          ) : null}
        </Section>

        {latestHomework ? (
          <Section
            title="Homework"
            aside={
              <span className="text-meta text-ink-2">
                Set {fmtDayShort(dayKey(latestHomework.startsAt, tz), today)}
              </span>
            }
          >
            <p className="p-4 whitespace-pre-wrap sm:p-5">{latestHomework.homework}</p>
          </Section>
        ) : null}

        <Section
          title="Balance"
          aside={
            balance > 0 ? (
              <Stamped tone="due" className="text-[0.9375rem]">
                Due {formatMoney(balance, tutor.currency)}
              </Stamped>
            ) : balance < 0 ? (
              <Stamped tone="upcoming" className="text-[0.9375rem]">
                Credit {formatMoney(-balance, tutor.currency)}
              </Stamped>
            ) : ledger.chargedCents > 0 ? (
              <Stamped tone="done" className="text-[0.9375rem]">
                All paid
              </Stamped>
            ) : null
          }
        >
          <div className="p-4 sm:p-5">
            {balance > 0 ? (
              <p>
                <span className="font-semibold">{formatMoney(balance, tutor.currency)}</span> is
                outstanding
                {ledger.unpaidLessons > 0
                  ? ` for ${ledger.unpaidLessons} ${ledger.unpaidLessons === 1 ? "lesson" : "lessons"}`
                  : ""}
                .
              </p>
            ) : balance < 0 ? (
              <p>
                You have paid {formatMoney(-balance, tutor.currency)} in advance. It will be used
                for the next lessons.
              </p>
            ) : ledger.chargedCents > 0 ? (
              <p>Everything is paid. Thank you.</p>
            ) : (
              <p className="text-ink-2">Nothing to pay yet. Lessons appear here once they have taken place.</p>
            )}
            {balance > 0 && tutor.paymentNote ? (
              <div className="mt-3 rounded-control bg-ground px-3 py-2.5">
                <p className="text-meta font-semibold text-ink-2">How to pay</p>
                <p className="mt-0.5 whitespace-pre-wrap">{tutor.paymentNote}</p>
              </div>
            ) : null}
          </div>
          {ledger.lines.length > 0 ? (
            <details className="group border-t border-line">
              <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between px-4 font-semibold text-ink-2 hover:text-ink sm:px-5 [&::-webkit-details-marker]:hidden">
                <span className="group-open:hidden">Show the full statement</span>
                <span className="hidden group-open:inline">Hide the statement</span>
              </summary>
              <div className="border-t border-line">
                <Statement
                  readOnly
                  lines={statementLines(ledger, { timezone: tz, currency: tutor.currency, today })}
                />
              </div>
            </details>
          ) : null}
        </Section>

        <Section title="Lessons so far">
          {record.length > 0 ? (
            <ul>
              {record.slice(0, 30).map((lesson) => {
                const tone = lessonTone(lesson.status, true);
                const paid = ledger.lessonState.get(lesson.id);
                return (
                  <li key={lesson.id} className="flex gap-3 border-b border-line px-4 py-3.5 last:border-b-0 sm:gap-4 sm:px-5">
                    <DateStamp parts={stampParts(lesson.startsAt, tz)} tone={tone} />
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className="font-semibold tabular-nums">
                          {fmtTimeRange(lesson.startsAt, lesson.minutes, tz)}
                        </span>
                        {tone !== "done" ? <StatusStamp tone={tone} /> : null}
                        {paid ? (
                          <MoneyStamp
                            state={paid}
                            amount={paid === "paid" ? undefined : formatMoney(lesson.priceCents, tutor.currency)}
                          />
                        ) : null}
                      </p>
                      {lesson.summary ? (
                        <p className="mt-1 whitespace-pre-wrap">{lesson.summary}</p>
                      ) : lesson.status === "completed" ? (
                        <p className="mt-1 text-ink-2">{lesson.topic ?? "No notes for this lesson."}</p>
                      ) : null}
                      {lesson.homework ? (
                        <p className="mt-1.5 whitespace-pre-wrap text-ink-2">
                          <span className="font-semibold text-ink">Homework: </span>
                          {lesson.homework}
                        </p>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="p-4 text-ink-2 sm:p-5">
              After each lesson, {tutorFirst} writes what was covered and any homework here.
            </p>
          )}
        </Section>

        <Section title="Files and links">
          {portal.materials.length > 0 ? (
            <ul>
              {portal.materials.map((item) => {
                const Icon =
                  item.kind === "link" ? Link2 : item.kind === "note" ? StickyNote : item.mimeType?.startsWith("image/") ? ImageIcon : FileText;
                const href =
                  item.kind === "file" ? `/p/${token}/files/${item.id}` : item.kind === "link" ? item.url! : undefined;
                const meta = [
                  item.fromFamily ? "Sent by you" : null,
                  item.kind === "file" ? fileKind(item.fileName, item.mimeType) : item.kind === "link" ? "Link" : "Note",
                  item.kind === "file" ? readableSize(item.sizeBytes) : null,
                  fmtDayShort(dayKey(item.createdAt, tz), today).replace(/^\w+ /, ""),
                ]
                  .filter(Boolean)
                  .join(" · ");
                return (
                  <li key={item.id} className="border-b border-line last:border-b-0">
                    <div className="flex items-center gap-3 px-4 py-3 sm:px-5">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-control bg-sunken text-ink-2">
                        <Icon className="size-5" aria-hidden="true" />
                      </span>
                      <div className="min-w-0 flex-1">
                        {href ? (
                          <a href={href} target="_blank" rel="noreferrer" className="block truncate font-semibold underline">
                            {item.title}
                          </a>
                        ) : (
                          <p className="truncate font-semibold">{item.title}</p>
                        )}
                        <p className="text-ink-2 tabular-nums">{meta}</p>
                      </div>
                      {item.kind === "file" ? (
                        <a
                          href={`/p/${token}/files/${item.id}?download=1`}
                          aria-label={`Download ${item.title}`}
                          title="Download"
                          className="inline-flex size-11 shrink-0 items-center justify-center rounded-control text-ink-2 transition-[background-color,color,scale] duration-150 ease-out hover:bg-sunken hover:text-ink active:scale-[0.94]"
                        >
                          <Download className="size-5" aria-hidden="true" />
                        </a>
                      ) : null}
                    </div>
                    {item.kind === "note" && item.body ? (
                      <p className="mx-4 mb-3 rounded-control bg-ground px-3 py-2.5 whitespace-pre-wrap sm:mr-5 sm:ml-[4.5rem]">
                        {item.body}
                      </p>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="p-4 text-ink-2 sm:p-5">
              Worksheets, notes and links from {tutorFirst} will appear here.
            </p>
          )}
          <div className="border-t border-line p-4 sm:px-5">
            <FamilyUpload token={token} tutorFirstName={tutorFirst} />
            <p className="mt-2 text-meta text-ink-3">
              Finished homework or a photo of {studentFirst}'s work. Up to 25 MB per file.
            </p>
          </div>
        </Section>

        <footer className="px-1 pt-2 pb-10 text-meta text-ink-3">
          <p>
            Times are shown in {zoneCity(tz)} time. This page is private to your family: anyone
            with the link can open it, so share it only with people who should see it.
          </p>
          <p className="mt-2">
            Questions? Write to {tutorFirst} at{" "}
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
        <Skeleton className="h-44 w-full rounded-panel" />
        <Skeleton className="h-32 w-full rounded-panel" />
        <Skeleton className="h-64 w-full rounded-panel" />
      </div>
    </div>
  );
}

export default function FamilyPage({ params }: PageProps<"/p/[token]">) {
  return (
    <Suspense fallback={<Loading />}>
      <Family params={params} />
    </Suspense>
  );
}
