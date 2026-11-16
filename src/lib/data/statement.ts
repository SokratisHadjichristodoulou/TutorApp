import type { StatementLine } from "@/components/students/statement";
import type { Ledger } from "@/lib/ledger";
import { formatMoney } from "@/lib/money";
import { dayKey, fmtDate, fmtMinutes } from "@/lib/time";

const monthName = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });

const statusWord = { completed: "Lesson", missed: "Missed lesson", cancelled: "Cancelled lesson", scheduled: "Lesson" };

/** Ledger lines as plain text rows, for the tutor's statement and the parent page. */
export function statementLines(
  ledger: Ledger,
  opts: { timezone: string; currency: string; today: string },
): StatementLine[] {
  return ledger.lines.map((line) => {
    const day = line.type === "lesson" ? dayKey(line.at, opts.timezone) : line.at.toISOString().slice(0, 10);
    const base = {
      id: line.id,
      type: line.type,
      dateLabel: fmtDate(day, opts.today),
      amount: formatMoney(line.amountCents, opts.currency),
    };
    if (line.type === "lesson") {
      return {
        ...base,
        title: `${statusWord[line.lesson.status]} · ${fmtMinutes(line.lesson.minutes)}`,
        detail: line.lesson.topic,
        remaining: formatMoney(line.amountCents - line.paidCents, opts.currency),
        state: line.state,
      };
    }
    if (line.type === "charge" && line.period) {
      return {
        ...base,
        title: `Monthly fee · ${monthName.format(new Date(`${line.period}T12:00:00Z`))}`,
        detail: line.note && line.note !== "Monthly fee" ? line.note : null,
        remaining: formatMoney(line.amountCents - line.paidCents, opts.currency),
        state: line.state,
      };
    }
    if (line.type === "charge") {
      return {
        ...base,
        title: line.note || "Extra charge",
        detail: null,
        remaining: formatMoney(line.amountCents - line.paidCents, opts.currency),
        state: line.state,
      };
    }
    return {
      ...base,
      title: "Payment received",
      detail: [line.method, line.note].filter(Boolean).join(" · ") || null,
      remaining: null,
      state: null,
    };
  });
}
