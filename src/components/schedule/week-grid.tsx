"use client";

import clsx from "clsx";
import { Check, Plus } from "lucide-react";
import type { CSSProperties, MouseEvent } from "react";
import { hueStyle } from "@/components/ui/student";
import { lessonTone } from "@/components/ui/stamps";
import type { LessonLite } from "@/components/workspace/types";
import { useWorkspace } from "@/components/workspace/workspace";

export const HOUR_PX = 56;

export type GridDay = {
  day: string;
  weekday: string;
  dayNumber: string;
  label: string;
  isToday: boolean;
  lessons: (LessonLite & { startMin: number; column: number; columns: number })[];
};

function toTime(minutes: number) {
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
}

/** The week as seven columns. Click a gap to add a lesson there; click a lesson to open it. */
export function WeekGrid({
  days,
  startHour,
  endHour,
  nowMin,
}: {
  days: GridDay[];
  startHour: number;
  endHour: number;
  /** Minutes since midnight right now, when today is in view. */
  nowMin: number | null;
}) {
  const ws = useWorkspace();
  const hours = Array.from({ length: endHour - startHour }, (_, i) => startHour + i);
  const height = hours.length * HOUR_PX;

  function addAt(event: MouseEvent<HTMLDivElement>, day: string) {
    if (event.target !== event.currentTarget) return;
    const y = event.clientY - event.currentTarget.getBoundingClientRect().top;
    const minutes = startHour * 60 + Math.floor(((y / HOUR_PX) * 60) / 30) * 30;
    ws.newLesson({ day, time: toTime(Math.max(0, Math.min(minutes, 23 * 60 + 30))) });
  }

  return (
    <div className="overflow-hidden rounded-panel border border-line bg-surface">
      <div className="grid grid-cols-[3.5rem_repeat(7,minmax(0,1fr))] border-b border-line">
        <div />
        {days.map((d) => (
          <div key={d.day} className="flex items-center justify-between gap-1 border-l border-line py-2 pr-1 pl-3">
            <span className="flex items-baseline gap-1.5">
              <span className={clsx("font-stamp text-meta font-bold tracking-[0.08em]", d.isToday ? "text-primary" : "text-ink-3")}>
                {d.weekday}
              </span>
              <span
                className={clsx(
                  "font-stamp text-title leading-none font-extrabold tabular-nums",
                  d.isToday ? "rounded-stamp bg-primary px-1.5 py-1 text-on-primary" : "text-ink",
                )}
              >
                {d.dayNumber}
              </span>
            </span>
            <button
              type="button"
              aria-label={`Add a lesson on ${d.label}`}
              title={`Add a lesson on ${d.label}`}
              onClick={() => ws.newLesson({ day: d.day })}
              className="flex size-8 cursor-pointer items-center justify-center rounded-control text-ink-3 transition-[background-color,color,scale] duration-150 ease-out hover:bg-sunken hover:text-ink active:scale-[0.94]"
            >
              <Plus className="size-4" aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-[3.5rem_repeat(7,minmax(0,1fr))]" style={{ height }}>
        <div className="relative">
          {hours.map((hour, i) => (
            <span
              key={hour}
              className="absolute right-2 -translate-y-1/2 text-meta text-ink-3 tabular-nums"
              style={{ top: i * HOUR_PX }}
            >
              {i === 0 ? "" : `${String(hour).padStart(2, "0")}:00`}
            </span>
          ))}
        </div>

        {days.map((d) => (
          <div
            key={d.day}
            onClick={(event) => addAt(event, d.day)}
            className={clsx(
              "relative cursor-cell border-l border-line",
              d.isToday && "bg-[oklch(0.985_0.012_165)]",
            )}
            style={{
              backgroundImage:
                "linear-gradient(to bottom, var(--color-line) 1px, transparent 1px)",
              backgroundSize: `100% ${HOUR_PX}px`,
            }}
          >
            {d.isToday && nowMin !== null && nowMin >= startHour * 60 && nowMin <= endHour * 60 ? (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 z-10 flex items-center"
                style={{ top: ((nowMin - startHour * 60) / 60) * HOUR_PX }}
              >
                <span className="-ml-1 size-2 rounded-full bg-due-solid" />
                <span className="h-px flex-1 bg-due-solid" />
              </div>
            ) : null}

            {d.lessons.map((lesson) => {
              const tone = lessonTone(lesson.status, lesson.ended);
              const top = ((lesson.startMin - startHour * 60) / 60) * HOUR_PX;
              const blockHeight = Math.max((lesson.minutes / 60) * HOUR_PX - 2, 26);
              const width = 100 / lesson.columns;
              const style: CSSProperties = {
                ...hueStyle(lesson.studentHue),
                top: top + 1,
                height: blockHeight,
                left: `calc(${lesson.column * width}% + 2px)`,
                width: `calc(${width}% - 4px)`,
              };
              return (
                <button
                  key={lesson.id}
                  type="button"
                  onClick={() => (tone === "upcoming" ? ws.editLesson(lesson) : ws.logLesson(lesson))}
                  style={style}
                  className={clsx(
                    "absolute z-[5] flex cursor-pointer flex-col overflow-hidden rounded-[6px] px-2 py-1 text-left text-meta leading-tight transition-[scale,box-shadow] duration-150 ease-out hover:z-20 hover:shadow-raised active:scale-[0.98]",
                    tone === "upcoming" && "hue-block",
                    tone === "done" && "hue-block-solid",
                    tone === "tolog" && "hue-block border-dashed",
                    tone === "warn" && "border border-warn-line bg-warn-soft text-warn",
                    tone === "void" && "border border-dashed border-line-strong bg-surface text-ink-3 line-through",
                  )}
                >
                  <span className="flex items-center gap-1 font-bold">
                    {tone === "done" ? <Check className="size-3.5 shrink-0" aria-hidden="true" /> : null}
                    <span className="truncate">{lesson.studentName}</span>
                  </span>
                  {blockHeight >= 40 ? (
                    <span className="truncate tabular-nums opacity-90">
                      {lesson.time} – {lesson.endTime}
                    </span>
                  ) : null}
                  <span className="sr-only">
                    {tone === "done" ? ", done" : tone === "tolog" ? ", not logged yet" : tone === "void" ? ", cancelled" : tone === "warn" ? ", missed" : ""}
                    , {d.label}
                  </span>
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
