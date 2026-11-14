import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Statement, type StatementLine } from "@/components/students/statement";
import { EmptyState, PageHeader, PageSkeleton, Panel } from "@/components/ui/layout";
import { StudentAvatar } from "@/components/ui/student";
import { RecordPaymentButton, RemindButton } from "@/components/workspace/buttons";
import { Workspace } from "@/components/workspace/workspace";
import { ledgersByStudent, listStudents, recentPayments } from "@/lib/data/queries";
import { workspaceData } from "@/lib/data/workspace";
import { formatMoney } from "@/lib/money";
import { requireReadyTutor } from "@/lib/session";
import { dayKey, fmtDate } from "@/lib/time";

export const metadata: Metadata = { title: "Payments" };

async function Payments() {
  const tutor = await requireReadyTutor();
  const now = new Date();
  const today = dayKey(now, tutor.timezone);
  const [data, everyone, ledgers, recent] = await Promise.all([
    workspaceData(tutor, now),
    listStudents(tutor.userId, true),
    ledgersByStudent(tutor.userId),
    recentPayments(tutor.userId, 40),
  ]);

  const rows = everyone
    .map((student) => ({ student, ledger: ledgers.get(student.id) }))
    .filter((row) => row.ledger && row.ledger.balanceCents !== 0);
  const owing = rows
    .filter((r) => r.ledger!.balanceCents > 0)
    .sort((a, b) => b.ledger!.balanceCents - a.ledger!.balanceCents);
  const credit = rows.filter((r) => r.ledger!.balanceCents < 0);
  const total = owing.reduce((sum, r) => sum + r.ledger!.balanceCents, 0);
  const active = new Set(data.students.map((s) => s.id));

  const oldestUnpaid = (studentId: string) => {
    const ledger = ledgers.get(studentId)!;
    const open = ledger.lines.filter((l) => l.type !== "payment" && l.state !== "paid");
    const oldest = open[open.length - 1];
    if (!oldest) return null;
    // A lesson is an instant; a charge is a calendar date and must not shift with the time zone.
    const day = oldest.type === "lesson" ? dayKey(oldest.at, tutor.timezone) : oldest.at.toISOString().slice(0, 10);
    return fmtDate(day, today);
  };

  const lines: StatementLine[] = recent.map(({ tx, studentName }) => ({
    id: tx.id,
    type: tx.kind,
    dateLabel: fmtDate(tx.occurredOn, today),
    title: studentName,
    detail:
      tx.kind === "payment"
        ? [tx.method, tx.note].filter(Boolean).join(" · ") || "Payment"
        : `Extra charge${tx.note ? ` · ${tx.note}` : ""}`,
    amount: formatMoney(tx.amountCents, tutor.currency),
    remaining: null,
    state: null,
  }));

  return (
    <Workspace data={data}>
      <PageHeader
        title="Payments"
        subtitle={
          total > 0
            ? `${formatMoney(total, tutor.currency)} owed by ${owing.length} ${owing.length === 1 ? "family" : "families"}.`
            : "Nobody owes you anything."
        }
        actions={<RecordPaymentButton variant="primary" />}
      />

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <div className="flex min-w-0 flex-col gap-5">
          <Panel
            title="Owed to you"
            flush
            action={
              total > 0 ? (
                <span className="text-lead font-bold text-due tabular-nums">
                  {formatMoney(total, tutor.currency)}
                </span>
              ) : null
            }
          >
            {owing.length > 0 ? (
              <ul>
                {owing.map(({ student, ledger }) => {
                  const since = oldestUnpaid(student.id);
                  return (
                    <li
                      key={student.id}
                      className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-line px-4 py-3 last:border-b-0 sm:px-5"
                    >
                      <StudentAvatar name={student.name} hue={student.hue} />
                      <div className="min-w-0 flex-1 basis-40">
                        <Link
                          href={`/students/${student.id}?tab=payments`}
                          className="block truncate font-semibold hover:underline"
                        >
                          {student.name}
                        </Link>
                        <p className="text-ink-2">
                          {ledger!.unpaidLessons > 0
                            ? `${ledger!.unpaidLessons} ${ledger!.unpaidLessons === 1 ? "lesson" : "lessons"}`
                            : "Extra charges"}
                          {since ? `, oldest from ${since}` : ""}
                        </p>
                      </div>
                      <span className="font-bold text-due tabular-nums">
                        {formatMoney(ledger!.balanceCents, tutor.currency)}
                      </span>
                      {active.has(student.id) ? (
                        <div className="flex items-center gap-2">
                          <RemindButton
                            studentId={student.id}
                            balanceCents={ledger!.balanceCents}
                            unpaidLessons={ledger!.unpaidLessons}
                          />
                          <RecordPaymentButton
                            size="sm"
                            prefill={{ studentId: student.id, amountCents: ledger!.balanceCents }}
                          >
                            Paid
                          </RecordPaymentButton>
                        </div>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <EmptyState title="All settled">
                Logging a lesson adds its price to that family's balance. When they pay, record it
                here and the oldest lessons are marked paid.
              </EmptyState>
            )}
          </Panel>

          {credit.length > 0 ? (
            <Panel title="Paid in advance" flush>
              <ul>
                {credit.map(({ student, ledger }) => (
                  <li
                    key={student.id}
                    className="flex items-center gap-3 border-b border-line px-4 py-3 last:border-b-0 sm:px-5"
                  >
                    <StudentAvatar name={student.name} hue={student.hue} />
                    <Link
                      href={`/students/${student.id}?tab=payments`}
                      className="min-w-0 flex-1 truncate font-semibold hover:underline"
                    >
                      {student.name}
                    </Link>
                    <span className="font-bold text-upcoming tabular-nums">
                      {formatMoney(-ledger!.balanceCents, tutor.currency)} credit
                    </span>
                  </li>
                ))}
              </ul>
            </Panel>
          ) : null}
        </div>

        <Panel title="Recent payments and charges" flush className="min-w-0">
          {lines.length > 0 ? (
            <Statement lines={lines} />
          ) : (
            <EmptyState title="Nothing recorded yet">
              Payments you record, and extra charges such as books, are listed here.
            </EmptyState>
          )}
        </Panel>
      </div>
    </Workspace>
  );
}

export default function PaymentsPage() {
  return (
    <Suspense fallback={<PageSkeleton rows={5} />}>
      <Payments />
    </Suspense>
  );
}
