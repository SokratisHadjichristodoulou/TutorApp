import clsx from "clsx";
import type { LessonStatus } from "@/lib/db/schema";
import type { ChargeState } from "@/lib/ledger";
import type { Stamp } from "@/lib/time";

export type LessonTone = "upcoming" | "done" | "warn" | "void" | "tolog";

/** Which ink a lesson is stamped in. A scheduled lesson that has already ended still needs logging. */
export function lessonTone(status: LessonStatus, ended: boolean): LessonTone {
  if (status === "completed") return "done";
  if (status === "missed") return "warn";
  if (status === "cancelled") return "void";
  return ended ? "tolog" : "upcoming";
}

const toneLabel: Record<LessonTone, string> = {
  upcoming: "Upcoming",
  done: "Done",
  warn: "Missed",
  void: "Cancelled",
  tolog: "To log",
};

/**
 * How a stamp lands when it is the one the tutor just made. "now" lands straight away;
 * "after-dialog" waits for the dialog that made it to leave, so the landing is not hidden.
 */
export type StampLanding = "now" | "after-dialog";

function landClass(land: StampLanding | undefined) {
  return land ? clsx("stamp-land", land === "after-dialog" && "stamp-land-late") : undefined;
}

/** The date block at the head of a lesson row: weekday, day, month. */
export function DateStamp({
  parts,
  tone,
  className,
  land,
}: {
  parts: Stamp;
  tone: LessonTone;
  className?: string;
  land?: StampLanding;
}) {
  return (
    <div
      className={clsx("date-stamp", `date-stamp-${tone}`, landClass(land), className)}
      aria-hidden="true"
    >
      <span className="ds-top">{parts.weekday}</span>
      <span className="ds-day">{parts.day}</span>
      <span className="ds-bottom">{parts.month}</span>
    </div>
  );
}

export function StatusStamp({ tone, className }: { tone: LessonTone; className?: string }) {
  const style =
    tone === "upcoming"
      ? "stamp-upcoming"
      : tone === "done"
        ? "stamp-done"
        : tone === "warn"
          ? "stamp-warn"
          : tone === "void"
            ? "stamp-void"
            : "stamp-quiet";
  return <span className={clsx("stamp", style, className)}>{toneLabel[tone]}</span>;
}

/** Paid, part paid or due, for a lesson that counts towards the balance. */
export function MoneyStamp({
  state,
  amount,
  className,
}: {
  state: ChargeState;
  amount?: string;
  className?: string;
}) {
  if (state === "paid") return <span className={clsx("stamp stamp-done", className)}>Paid</span>;
  return (
    <span className={clsx("stamp stamp-due", className)}>
      {state === "part" ? "Part paid" : "Due"}
      {amount ? <span>{amount}</span> : null}
    </span>
  );
}

export function Stamped({
  tone,
  children,
  className,
  land,
}: {
  tone: "upcoming" | "done" | "due" | "warn" | "quiet";
  children: React.ReactNode;
  className?: string;
  land?: StampLanding;
}) {
  return <span className={clsx("stamp", `stamp-${tone}`, landClass(land), className)}>{children}</span>;
}
