"use client";

import { CalendarPlus, Check, ChevronRight, Copy, FolderOpen, Mail, MessageCircle, Phone } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { LogoMark } from "@/components/logo";
import { BackHome, openInvite } from "@/components/portal/invite";
import { Loaded } from "@/components/shell/loaded";
import { Statement } from "@/components/students/statement";
import { Button, buttonClass } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/layout";
import { DateStamp, MoneyStamp, Stamped, StatusStamp, lessonTone } from "@/components/ui/stamps";
import { StudentAvatar, StudentDot } from "@/components/ui/student";
import { parentPageByToken, tokenFromPath } from "@/lib/data/portal";
import { statementLines } from "@/lib/data/statement";
import { buildLedger } from "@/lib/ledger";
import { formatMoney } from "@/lib/money";
import { firstName, firstNames, mailtoUrl, whatsappUrl, owedFor } from "@/lib/share";
import { appOrigin } from "@/lib/urls";
import { dayKey, fmtDayLong, fmtDayShort, fmtTimeRange, stampParts, zoneCity } from "@/lib/time";

/** Copies a child's own invite, for the parent to send them. */
function CopyInvite({ path, childFirst }: { path: string; childFirst: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <Button
      variant="secondary"
      size="sm"
      icon={copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(`${appOrigin()}${path}`);
          setCopied(true);
          setTimeout(() => setCopied(false), 1800);
        } catch {
          toast.error("Copying isn't allowed here. Ask your tutor to send the invite instead.");
        }
      }}
    >
      {copied ? "Invite copied" : `Copy ${childFirst}'s invite`}
    </Button>
  );
}

const summaryRow =
  "flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 font-semibold text-ink-2 hover:text-ink sm:px-5 [&::-webkit-details-marker]:hidden";

/**
 * The parent's page: what is due and what was paid, for every child they have with this tutor,
 * the record of each lesson, and a way to ask the tutor something. Materials are not here; they
 * are on each student's own page.
 */
async function loadParentPage(_query: URLSearchParams, pathname: string) {
  const token = tokenFromPath(pathname);
  // An invite until a parent's account has added it: see openInvite.
  const opened = await openInvite("parent", token, () => parentPageByToken(token));
  if ("screen" in opened) return opened.screen;
  const page = opened.page;

  const { tutor } = page;
  const now = new Date();
  const nowMs = now.getTime();
  const tz = tutor.timezone;
  const today = dayKey(now, tz);
  const money = (cents: number) => formatMoney(cents, tutor.currency);
  const tutorFirst = firstName(tutor.name) || tutor.name;

  const children = page.children.map(({ student, lessons, transactions }) => {
    const ledger = buildLedger(lessons, transactions);
    const endOf = (l: (typeof lessons)[number]) => l.startsAt.getTime() + l.minutes * 60_000;
    const upcoming = lessons
      .filter((l) => l.status === "scheduled" && endOf(l) > nowMs)
      .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
    const record = lessons.filter((l) => l.status !== "scheduled");
    return { student, ledger, upcoming, record };
  });

  const several = children.length > 1;
  const names = children.map((c) => c.student.name);
  const namesShort = firstNames(names);
  const due = children.reduce((sum, c) => sum + Math.max(c.ledger.balanceCents, 0), 0);
  const credit = children.reduce((sum, c) => sum + Math.max(-c.ledger.balanceCents, 0), 0);
  const unpaidLessons = children.reduce(
    (sum, c) => sum + (c.ledger.balanceCents > 0 ? c.ledger.unpaidLessons : 0),
    0,
  );
  const unpaidMonths = children.reduce(
    (sum, c) => sum + (c.ledger.balanceCents > 0 ? c.ledger.unpaidMonths : 0),
    0,
  );
  const owedWhat = owedFor(unpaidLessons, unpaidMonths);
  const everCharged = children.some((c) => c.ledger.chargedCents > 0);

  // A message to the tutor opens in WhatsApp when they gave a number, and in email otherwise.
  const write = (subject: string, text: string) =>
    tutor.phone ? whatsappUrl(tutor.phone, text) : mailtoUrl(tutor.email, subject, text);
  const hello = `Hi ${tutorFirst},`;
  const about = `${namesShort}'s lessons`;
  const questions: [string, string][] = [
    ["A question about a payment", `${hello} I have a question about a payment for ${about}: `],
    ["Move or cancel a lesson", `${hello} could we move or cancel one of ${about}? `],
    ["Something else", `${hello} a question about ${about}: `],
  ];

  return (
    <>
      <header className="pt-[env(safe-area-inset-top)] text-ink">
        <div className="mx-auto max-w-2xl px-4 pt-2 sm:px-6 sm:pt-4">
          {/* Whose page this is, as the page's top bar: the same place the wordmark has on /find. */}
          <p className="flex min-h-14 items-center gap-2 font-semibold text-ink-2">
            <LogoMark className="size-6 shrink-0 text-primary" />
            Lessons with {tutor.name}
          </p>
          <h1 dir="auto" className="mt-6 text-left text-display font-bold sm:mt-8">
            {several ? namesShort : names[0]}
          </h1>
          <p className="mt-0.5 text-ink-2">Payments and lesson record</p>
        </div>
      </header>

      <main className="mx-auto flex max-w-2xl flex-col gap-6 px-4 pt-6 pb-10 sm:px-6">
        <BackHome />
        {/* The first thing a parent comes for: is anything due, and how do I pay it. */}
        <section className="card">
          <div className="p-4 sm:p-5">
            <h2 className="font-semibold text-ink-2">
              {due > 0 ? "To pay" : "Balance"}
            </h2>
            {due > 0 ? (
              <>
                <p className="mt-1 text-[2.75rem] leading-[3rem] font-bold tracking-[-0.035em] text-due tabular-nums">
                  {money(due)}
                </p>
                <p className="text-ink-2">
                  Outstanding
                  {owedWhat ? ` for ${owedWhat}` : ""}
                  {several ? ", for all children together" : ""}.
                </p>
              </>
            ) : credit > 0 ? (
              <>
                <p className="mt-1 text-[2.75rem] leading-[3rem] font-bold tracking-[-0.035em] text-upcoming tabular-nums">
                  {money(credit)}
                </p>
                <p className="text-ink-2">Paid in advance. It will be used for the next lessons.</p>
              </>
            ) : everCharged ? (
              <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
                <Stamped tone="done" className="text-[0.9375rem]">
                  All paid
                </Stamped>
                <span>Everything is paid. Thank you.</span>
              </p>
            ) : (
              <p className="mt-1 text-ink-2">
                Nothing to pay yet. Lessons appear here once they have taken place.
              </p>
            )}

            {due > 0 && tutor.paymentNote ? (
              <div className="mt-5 rounded-[12px] bg-sunken/70 px-4 py-3">
                <p className="text-meta font-semibold text-ink-2">How to pay</p>
                <p dir="auto" className="mt-0.5 text-left whitespace-pre-wrap">
                  {tutor.paymentNote}
                </p>
              </div>
            ) : null}

            {due > 0 ? (
              <div className="mt-4">
                <a
                  href={write(
                    `Payment for ${about}`,
                    `${hello} I have just paid ${money(due)} for ${about}.`,
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className={buttonClass({ variant: "secondary", size: "lg", className: "w-full sm:w-auto" })}
                >
                  {tutor.phone ? (
                    <MessageCircle className="size-5" aria-hidden="true" />
                  ) : (
                    <Mail className="size-5" aria-hidden="true" />
                  )}
                  Tell {tutorFirst} you've paid
                </a>
              </div>
            ) : null}
          </div>

          {several ? (
            <ul className="sep-top">
              {children.map(({ student, ledger }) => (
                <li
                  key={student.id}
                  className="sep flex items-center gap-3 px-4 py-2.5 sm:px-5"
                >
                  <StudentDot hue={student.hue} />
                  <a href={`#child-${student.id}`} dir="auto" className="min-w-0 flex-1 truncate text-left font-semibold underline">
                    {student.name}
                  </a>
                  {ledger.balanceCents > 0 ? (
                    <span className="font-semibold text-due tabular-nums">{money(ledger.balanceCents)}</span>
                  ) : ledger.balanceCents < 0 ? (
                    <span className="text-upcoming tabular-nums">{money(-ledger.balanceCents)} credit</span>
                  ) : (
                    <span className="text-ink-2">{ledger.chargedCents > 0 ? "Paid" : "Nothing yet"}</span>
                  )}
                </li>
              ))}
            </ul>
          ) : null}
        </section>

        {children.map(({ student, ledger, upcoming, record }) => {
          const balance = ledger.balanceCents;
          const childFirst = firstName(student.name) || student.name;
          const last = record.find((l) => l.status === "completed");
          return (
            <section
              key={student.id}
              id={`child-${student.id}`}
              className="scroll-mt-4 card"
            >
              <div className="sep flex flex-wrap items-center justify-between gap-x-3 gap-y-2 px-4 py-4 sm:px-5">
                <div className="flex min-w-0 items-center gap-3">
                  <StudentAvatar name={student.name} hue={student.hue} />
                  <div className="min-w-0">
                    <h2 dir="auto" className="truncate text-left text-lead font-[650]">
                      {student.name}
                    </h2>
                    {student.subject || (student.billing === "month" && student.monthlyCents) ? (
                      <p dir="auto" className="truncate text-left text-ink-2">
                        {[
                          student.subject,
                          student.billing === "month" && student.monthlyCents
                            ? `${money(student.monthlyCents)} a month`
                            : null,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    ) : null}
                  </div>
                </div>
                {balance > 0 ? (
                  <span className="font-semibold text-due tabular-nums">Due {money(balance)}</span>
                ) : balance < 0 ? (
                  <span className="font-semibold text-upcoming tabular-nums">Credit {money(-balance)}</span>
                ) : ledger.chargedCents > 0 ? (
                  <Stamped tone="done" className="text-[0.9375rem]">
                    Paid
                  </Stamped>
                ) : null}
              </div>

              {ledger.lines.length > 0 ? (
                <details className="group sep">
                  <summary className={summaryRow}>
                    <span>
                      Payments and charges
                      {owedFor(ledger.unpaidLessons, ledger.unpaidMonths) && balance > 0 ? (
                        <span className="font-normal">
                          {" "}
                          · {owedFor(ledger.unpaidLessons, ledger.unpaidMonths)} unpaid
                        </span>
                      ) : null}
                    </span>
                    <ChevronRight
                      className="size-5 shrink-0 transition-[rotate] duration-150 ease-out group-open:rotate-90 motion-reduce:transition-none"
                      aria-hidden="true"
                    />
                  </summary>
                  <div className="sep-top">
                    <Statement
                      readOnly
                      lines={statementLines(ledger, { timezone: tz, currency: tutor.currency, today })}
                    />
                  </div>
                </details>
              ) : null}

              <div className="sep px-4 py-3.5 sm:px-5">
                <h3 className="text-meta font-semibold text-ink-2">Coming up</h3>
                {upcoming.length > 0 ? (
                  <ul className="mt-1.5 flex flex-col gap-1">
                    {upcoming.slice(0, 3).map((lesson) => (
                      <li key={lesson.id} className="flex flex-wrap items-baseline justify-between gap-x-3">
                        <span className="font-semibold">
                          {fmtDayLong(dayKey(lesson.startsAt, tz), today)}
                          {lesson.groupName ? (
                            <span className="font-normal text-ink-2">
                              {" "}
                              · Group: <span dir="auto">{lesson.groupName}</span>
                            </span>
                          ) : null}
                        </span>
                        <span className="text-ink-2 tabular-nums">
                          {fmtTimeRange(lesson.startsAt, lesson.minutes, tz)}
                        </span>
                      </li>
                    ))}
                    {upcoming.length > 3 ? (
                      <li className="text-ink-2">and {upcoming.length - 3} more scheduled</li>
                    ) : null}
                  </ul>
                ) : (
                  <p className="mt-1 text-ink-2">
                    No lesson is scheduled yet. When {tutorFirst} adds one it appears here.
                  </p>
                )}
              </div>

              {last ? (
                <div className="sep px-4 py-3.5 sm:px-5">
                  <h3 className="text-meta font-semibold text-ink-2">
                    Last lesson · {fmtDayShort(dayKey(last.startsAt, tz), today)}
                  </h3>
                  <p dir="auto" className="mt-1 text-left whitespace-pre-wrap">
                    {last.summary ?? last.topic ?? "No notes for this lesson."}
                  </p>
                  {last.homework ? (
                    <p dir="auto" className="mt-1.5 text-left whitespace-pre-wrap text-ink-2">
                      <span className="font-semibold text-ink">Homework: </span>
                      {last.homework}
                    </p>
                  ) : null}
                </div>
              ) : null}

              {record.length > 0 ? (
                <details className="group sep">
                  <summary className={summaryRow}>
                    <span>
                      All lessons so far <span className="font-normal tabular-nums">· {record.length}</span>
                    </span>
                    <ChevronRight
                      className="size-5 shrink-0 transition-[rotate] duration-150 ease-out group-open:rotate-90 motion-reduce:transition-none"
                      aria-hidden="true"
                    />
                  </summary>
                  <ul className="sep-top">
                    {record.slice(0, 60).map((lesson) => {
                      const tone = lessonTone(lesson.status, true);
                      const paid = ledger.lessonState.get(lesson.id);
                      return (
                        <li
                          key={lesson.id}
                          className="sep flex gap-3 px-4 py-3.5 [--sep-inset:4.75rem] sm:[--sep-inset-sm:5.25rem] sm:gap-4 sm:px-5"
                        >
                          <DateStamp parts={stampParts(lesson.startsAt, tz)} tone={tone} />
                          <div className="min-w-0 flex-1">
                            <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                              <span className="font-semibold tabular-nums">
                                {fmtTimeRange(lesson.startsAt, lesson.minutes, tz)}
                              </span>
                              {lesson.groupName ? (
                                <span className="text-ink-2">
                                  Group: <span dir="auto">{lesson.groupName}</span>
                                </span>
                              ) : null}
                              {tone !== "done" ? <StatusStamp tone={tone} /> : null}
                              {paid ? (
                                <MoneyStamp
                                  state={paid}
                                  amount={paid === "paid" ? undefined : money(lesson.priceCents)}
                                />
                              ) : null}
                            </p>
                            {lesson.summary ? (
                              <p dir="auto" className="mt-1 text-left whitespace-pre-wrap">
                                {lesson.summary}
                              </p>
                            ) : lesson.status === "completed" ? (
                              <p dir="auto" className="mt-1 text-left text-ink-2">
                                {lesson.topic ?? "No notes for this lesson."}
                              </p>
                            ) : null}
                            {lesson.homework ? (
                              <p dir="auto" className="mt-1.5 text-left whitespace-pre-wrap text-ink-2">
                                <span className="font-semibold text-ink">Homework: </span>
                                {lesson.homework}
                              </p>
                            ) : null}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </details>
              ) : (
                <p className="sep px-4 py-3.5 text-ink-2 sm:px-5">
                  After each lesson, {tutorFirst} writes what was covered and any homework here.
                </p>
              )}

              {/* The materials are the student's, behind their own account: the parent passes the
                  invite on rather than opening it (it would go on the parent's account otherwise). */}
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3 sm:px-5">
                <FolderOpen className="size-5 shrink-0 text-ink-2" aria-hidden="true" />
                <p className="min-w-0 flex-1 basis-48 text-ink-2">
                  <span dir="auto">{childFirst}</span>&apos;s materials and homework are on {childFirst}&apos;s own student
                  account. Send them their invite to make it.
                </p>
                <CopyInvite path={`/s/${student.studentToken}`} childFirst={childFirst} />
              </div>
            </section>
          );
        })}

        <section className="card">
          <div className="sep px-4 py-3.5 sm:px-5">
            <h2 className="text-lead font-[650]">Questions?</h2>
            <p className="text-ink-2">
              {tutor.phone
                ? `Pick one and it opens a message to ${tutorFirst} in WhatsApp, ready to finish.`
                : `Pick one and it opens an email to ${tutorFirst}, ready to finish.`}
            </p>
          </div>
          <ul>
            {questions.map(([label, text]) => (
              <li key={label} className="sep">
                <a
                  href={write(label, text)}
                  target="_blank"
                  rel="noreferrer"
                  className="flex min-h-12 items-center gap-3 px-4 font-semibold transition-[background-color] duration-150 ease-out hover:bg-sunken active:bg-sunken sm:px-5"
                >
                  <span className="min-w-0 flex-1">{label}</span>
                  <ChevronRight className="size-5 shrink-0 text-ink-3" aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
          <div className="flex flex-col items-start gap-x-6 gap-y-1 px-4 py-3 pointer-coarse:gap-y-0 sm:flex-row sm:flex-wrap sm:px-5">
            {tutor.phone ? (
              <a
                href={`tel:${tutor.phone.replace(/[^\d+]/g, "")}`}
                className="inline-flex items-center gap-2 underline pointer-coarse:py-2"
              >
                <Phone className="size-4 shrink-0 text-ink-2" aria-hidden="true" />
                {tutor.phone}
              </a>
            ) : null}
            <a
              href={`mailto:${tutor.email}`}
              className="inline-flex min-w-0 items-center gap-2 underline pointer-coarse:py-2"
            >
              <Mail className="size-4 shrink-0 text-ink-2" aria-hidden="true" />
              <span className="break-all">{tutor.email}</span>
            </a>
          </div>
        </section>

        <a
          href={`/cal/${token}.ics`}
          className={buttonClass({ variant: "ghost", size: "lg", className: "self-start" })}
        >
          <CalendarPlus className="size-5" aria-hidden="true" />
          Add {several ? "all the lessons" : "the lessons"} to your calendar
        </a>

        <footer className="flex flex-col gap-2 px-1 pb-10 text-meta text-ink-3">
          <p>
            Times are shown in {zoneCity(tz)} time. This page is on your account: it opens only when
            you are signed in.
          </p>
        </footer>
      </main>
    </>
  );
}

function Loading() {
  return (
    <div role="status" aria-label="Loading">
      <div>
        <div className="mx-auto max-w-2xl px-4 pt-6 pb-7 sm:px-6">
          <div className="h-5 w-44 rounded-[6px] bg-sunken" />
          <div className="mt-4 h-8 w-56 rounded-[6px] bg-sunken" />
        </div>
      </div>
      <div className="mx-auto flex max-w-2xl flex-col gap-5 px-4 py-6 sm:px-6">
        <Skeleton className="h-40 w-full rounded-panel" />
        <Skeleton className="h-72 w-full rounded-panel" />
        <Skeleton className="h-48 w-full rounded-panel" />
      </div>
    </div>
  );
}

export default function ParentPageView() {
  return <Loaded load={loadParentPage} fallback={<Loading />} />;
}
