import { ChevronRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "@/components/link";
import { Suspense } from "react";
import { AddStudentButton } from "@/components/students/student-form";
import { EmptyState, PageHeader, PageSkeleton } from "@/components/ui/layout";
import { Stamped } from "@/components/ui/stamps";
import { StudentAvatar } from "@/components/ui/student";
import { ledgersByStudent, lessonsBetween, listParents, listStudents } from "@/lib/data/queries";
import { parentOptions } from "@/lib/data/workspace";
import type { Student } from "@/lib/db/schema";
import type { Ledger } from "@/lib/ledger";
import { formatMoney } from "@/lib/money";
import { requireReadyTutor } from "@/lib/session";
import { dayKey, fmtDayRelative, fmtTime } from "@/lib/time";

export const metadata: Metadata = { title: "Students" };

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
        href={`/students/${student.id}`}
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

async function Students({ searchParams }: Pick<PageProps<"/students">, "searchParams">) {
  const [tutor, params] = await Promise.all([requireReadyTutor(), searchParams]);
  const now = new Date();
  const today = dayKey(now, tutor.timezone);
  const horizon = new Date(now.getTime() + 60 * 86_400_000);

  const [all, parents, ledgers, coming] = await Promise.all([
    listStudents(tutor.userId, true),
    listParents(tutor.userId),
    ledgersByStudent(tutor.userId),
    lessonsBetween(tutor.userId, now, horizon),
  ]);

  const nextByStudent = new Map<string, string>();
  for (const lesson of coming) {
    if (lesson.status !== "scheduled" || nextByStudent.has(lesson.studentId)) continue;
    nextByStudent.set(
      lesson.studentId,
      `Next: ${fmtDayRelative(dayKey(lesson.startsAt, tutor.timezone), today)}, ${fmtTime(lesson.startsAt, tutor.timezone)}`,
    );
  }

  const active = all.filter((s) => !s.archivedAt);
  const archived = all.filter((s) => s.archivedAt);
  const defaults = {
    currency: tutor.currency,
    rateCents: tutor.rateCents,
    lessonMinutes: tutor.lessonMinutes,
    parents: parentOptions(parents, all),
  };

  return (
    <>
      <PageHeader
        title="Students"
        subtitle={
          active.length === 0
            ? "Nobody here yet."
            : `${active.length} ${active.length === 1 ? "student" : "students"}`
        }
        actions={<AddStudentButton defaults={defaults} autoOpen={params.new === "1"} />}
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

export default function StudentsPage({ searchParams }: PageProps<"/students">) {
  return (
    <Suspense fallback={<PageSkeleton rows={5} />}>
      <Students searchParams={searchParams} />
    </Suspense>
  );
}
