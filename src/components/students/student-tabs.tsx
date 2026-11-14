"use client";

import { Tabs } from "@base-ui/react/tabs";
import { useState, type ReactNode } from "react";

export type StudentTab = "lessons" | "materials" | "payments" | "details";

const labels: [StudentTab, string][] = [
  ["lessons", "Lessons"],
  ["materials", "Materials"],
  ["payments", "Payments"],
  ["details", "Details"],
];

/** Panels are rendered on the server and handed in, so switching tabs never waits. */
export function StudentTabs({
  initial,
  panels,
  counts,
}: {
  initial: StudentTab;
  panels: Record<StudentTab, ReactNode>;
  counts?: Partial<Record<StudentTab, number>>;
}) {
  const [tab, setTab] = useState<StudentTab>(initial);
  return (
    <Tabs.Root
      value={tab}
      onValueChange={(value) => {
        setTab(value as StudentTab);
        // Keep the tab in the address so a reload or a shared link lands in the same place.
        const url = new URL(window.location.href);
        url.searchParams.set("tab", String(value));
        window.history.replaceState(null, "", url);
      }}
    >
      {/* Nothing in the tab row animates while it is driven from the keyboard. */}
      <Tabs.List className="group/tabs relative -mx-4 mb-5 flex gap-1 overflow-x-auto border-b border-line px-4 [scrollbar-width:none] sm:mx-0 sm:px-0">
        {labels.map(([value, label]) => (
          <Tabs.Tab
            key={value}
            value={value}
            className="flex h-11 shrink-0 cursor-pointer items-center gap-2 rounded-t-control px-3 font-semibold text-ink-2 transition-[color] duration-150 ease-out group-has-[:focus-visible]/tabs:transition-none hover:text-ink data-[active]:text-ink"
          >
            {label}
            {counts?.[value] ? (
              <span className="rounded-full bg-sunken px-1.5 text-meta font-semibold text-ink-2 tabular-nums">
                {counts[value]}
              </span>
            ) : null}
          </Tabs.Tab>
        ))}
        <Tabs.Indicator className="absolute bottom-0 left-0 h-0.5 w-[var(--active-tab-width)] translate-x-[var(--active-tab-left)] rounded-full bg-primary transition-[translate] duration-180 ease-out group-has-[:focus-visible]/tabs:transition-none motion-reduce:transition-none" />
      </Tabs.List>
      {labels.map(([value]) => (
        <Tabs.Panel key={value} value={value} className="outline-none" keepMounted>
          {panels[value]}
        </Tabs.Panel>
      ))}
    </Tabs.Root>
  );
}
