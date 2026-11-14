import { DateStamp, Stamped } from "@/components/ui/stamps";
import { Wordmark } from "@/components/logo";

const sample = [
  { parts: { weekday: "MON", day: "9", month: "NOV", year: "2026", time: "17:00" }, tone: "done" as const, line: "Quadratics: completing the square", stamp: <Stamped tone="done">Paid</Stamped> },
  { parts: { weekday: "THU", day: "12", month: "NOV", year: "2026", time: "17:00" }, tone: "done" as const, line: "Past paper 2, questions 1 to 8", stamp: <Stamped tone="due">Due €45.00</Stamped> },
  { parts: { weekday: "MON", day: "16", month: "NOV", year: "2026", time: "17:00" }, tone: "upcoming" as const, line: "Next lesson, 17:00", stamp: <Stamped tone="upcoming">Upcoming</Stamped> },
];

export default function AuthLayout({ children }: LayoutProps<"/auth">) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <aside className="hidden flex-col justify-between bg-rail p-12 text-rail-ink lg:flex">
        <Wordmark className="text-title" />
        <div>
          <p className="max-w-[18ch] text-display font-bold tracking-[-0.015em]">
            Log the lesson once. The parent already knows.
          </p>
          <p className="mt-4 max-w-[44ch] text-lead text-rail-ink-2">
            Every student gets one private page with the next lesson, what you covered, the
            homework, shared files and the balance.
          </p>
          <figure className="mt-10 max-w-md rounded-panel bg-surface p-2 text-ink shadow-pop">
            <ul>
              {sample.map((row) => (
                <li
                  key={row.parts.day}
                  className="flex items-center gap-3 border-b border-line p-3 last:border-b-0"
                >
                  <DateStamp parts={row.parts} tone={row.tone} />
                  <span className="min-w-0 flex-1 truncate">{row.line}</span>
                  {row.stamp}
                </li>
              ))}
            </ul>
            <figcaption className="px-3 pt-2 pb-1 text-meta text-ink-3">
              An example of a student's record.
            </figcaption>
          </figure>
        </div>
        <p className="text-meta text-rail-ink-2">For private tutors, their students and the parents.</p>
      </aside>
      <main className="flex flex-col px-5 py-8 sm:px-10">
        <Wordmark className="text-lead text-primary lg:hidden" />
        <div className="m-auto w-full max-w-sm py-10">{children}</div>
      </main>
    </div>
  );
}
