"use client";

import Link from "@/components/link";
import { Loaded } from "@/components/shell/loaded";
import { Statement, type StatementLine } from "@/components/students/statement";
import { EmptyState, PageHeader, PageSkeleton, Panel } from "@/components/ui/layout";
import { StudentAvatar } from "@/components/ui/student";
import { RecordPaymentButton, RemindButton } from "@/components/workspace/buttons";
import { Workspace } from "@/components/workspace/workspace";
import { ledgersByStudent, listParents, listStudents, recentPayments } from "@/lib/data/queries";
import { workspaceData } from "@/lib/data/workspace";
import { studentHref } from "@/lib/links";
import { formatMoney } from "@/lib/money";
import { owedByParent } from "@/lib/owed";
import { requireReadyTutor } from "@/lib/session";
import { firstNames, owedFor } from "@/lib/share";
import { dayKey, fmtDate } from "@/lib/time";

async function loadPayments() {
  const tutor = await requireReadyTutor();
  const now = new Date();
  const today = dayKey(now, tutor.timezone);
  const [data, everyone, parents, ledgers, recent] = await Promise.all([
    workspaceData(tutor, now),
    listStudents(tutor.userId, true),
    listParents(tutor.userId),
    ledgersByStudent(tutor.userId),
    recentPayments(tutor.userId, 40),
  ]);

  const rows = everyone
    .map((student) => ({ student, ledger: ledgers.get(student.id) }))
    .filter((row) => row.ledger && row.ledger.balanceCents !== 0);
  // One block per parent: brothers and sisters are billed, and reminded, together.
  const owing = owedByParent(everyone, ledgers);
  const credit = rows.filter((r) => r.ledger!.balanceCents < 0);
  const total = owing.reduce((sum, group) => sum + group.balanceCents, 0);
  const active = new Set(data.students.map((s) => s.id));
  const parentName = new Map(parents.map((p) => [p.id, p.name]));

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
            ? `${formatMoney(total, tutor.currency)} owed by ${owing.length} ${owing.length === 1 ? "parent" : "parents"}.`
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
                <span className="text-lead font-[650] text-due tabular-nums">
                  {formatMoney(total, tutor.currency)}
                </span>
              ) : null
            }
          >
            {owing.length > 0 ? (
              <ul>
                {owing.map((group) => {
                  const shared = group.rows.length > 1;
                  const remindable = group.rows.filter(({ student }) => active.has(student.id));
                  return (
                    <li key={group.key} className="sep [--sep-inset:4.25rem] sm:[--sep-inset-sm:4.5rem]">
                      {shared ? (
                        // Brothers and sisters: one total and one reminder for the parent, then
                        // each child's own amount below.
                        <div className="sep flex flex-wrap items-center gap-x-3 gap-y-2 bg-ground px-4 py-2.5 sm:px-5">
                          <p className="min-w-0 flex-1 basis-40">
                            <span dir="auto" className="block truncate font-semibold">
                              {(group.parentId && parentName.get(group.parentId)) ||
                                firstNames(group.rows.map((row) => row.student.name))}
                            </span>
                            <span className="text-ink-2">{group.rows.length} children on one bill</span>
                          </p>
                          <span className="font-semibold text-due tabular-nums">
                            {formatMoney(group.balanceCents, tutor.currency)}
                          </span>
                          {remindable.length > 0 ? (
                            <RemindButton
                              studentIds={remindable.map((row) => row.student.id)}
                              balanceCents={remindable.reduce((sum, row) => sum + row.ledger.balanceCents, 0)}
                              unpaidLessons={remindable.reduce((sum, row) => sum + row.ledger.unpaidLessons, 0)}
                              unpaidMonths={remindable.reduce((sum, row) => sum + row.ledger.unpaidMonths, 0)}
                            >
                              Remind for all
                            </RemindButton>
                          ) : null}
                        </div>
                      ) : null}
                      {group.rows.map(({ student, ledger }) => {
                        const since = oldestUnpaid(student.id);
                        return (
                          <div
                            key={student.id}
                            className="sep flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3 [--sep-inset:4.25rem] sm:px-5 sm:[--sep-inset-sm:4.5rem]"
                          >
                            <StudentAvatar name={student.name} hue={student.hue} />
                            <div className="min-w-0 flex-1 basis-40">
                              <Link
                                href={studentHref(student.id, "payments")}
                                dir="auto"
                                className="block truncate text-left font-semibold hover:underline"
                              >
                                {student.name}
                              </Link>
                              <p className="text-ink-2">
                                {owedFor(ledger.unpaidLessons, ledger.unpaidMonths)
                                  ? owedFor(ledger.unpaidLessons, ledger.unpaidMonths).replace(/^./, (c) => c.toUpperCase())
                                  : "Extra charges"}
                                {since ? `, oldest from ${since}` : ""}
                              </p>
                            </div>
                            <span className={shared ? "font-semibold tabular-nums" : "font-semibold text-due tabular-nums"}>
                              {formatMoney(ledger.balanceCents, tutor.currency)}
                            </span>
                            {active.has(student.id) ? (
                              <div className="flex items-center gap-2">
                                {!shared ? (
                                  <RemindButton
                                    studentIds={[student.id]}
                                    balanceCents={ledger.balanceCents}
                                    unpaidLessons={ledger.unpaidLessons}
                                    unpaidMonths={ledger.unpaidMonths}
                                  />
                                ) : null}
                                <RecordPaymentButton
                                  size="sm"
                                  prefill={{ studentId: student.id, amountCents: ledger.balanceCents }}
                                >
                                  Paid
                                </RecordPaymentButton>
                              </div>
                            ) : null}
                          </div>
                        );
                      })}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <EmptyState title="All settled">
                Logging a lesson adds its price to the parent's balance. When they pay, record it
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
                    className="sep flex items-center gap-3 px-4 py-3 [--sep-inset:4.25rem] sm:px-5 sm:[--sep-inset-sm:4.5rem]"
                  >
                    <StudentAvatar name={student.name} hue={student.hue} />
                    <Link
                      href={studentHref(student.id, "payments")}
                      className="min-w-0 flex-1 truncate font-semibold hover:underline"
                    >
                      {student.name}
                    </Link>
                    <span className="font-semibold text-upcoming tabular-nums">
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

export default function PaymentsView() {
  return <Loaded load={loadPayments} fallback={<PageSkeleton rows={5} />} />;
}
