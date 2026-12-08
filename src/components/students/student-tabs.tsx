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

/** Panels are handed in already drawn, so switching tabs never waits. */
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
      {/* A segmented control: the white chip slides to the tab in use. Nothing in it animates while
          it is driven from the keyboard. */}
      <Tabs.List className="group/tabs relative mb-5 flex w-full gap-0.5 overflow-x-auto rounded-[12px] bg-sunken p-[3px] [scrollbar-width:none] contrast-more:ring-1 contrast-more:ring-line-strong contrast-more:ring-inset sm:inline-flex sm:w-auto">
        <Tabs.Indicator className="absolute top-[3px] bottom-[3px] left-0 w-[var(--active-tab-width)] translate-x-[var(--active-tab-left)] rounded-[9px] bg-surface shadow-raised transition-[translate,width] duration-200 ease-out group-has-[:focus-visible]/tabs:transition-none motion-reduce:transition-none" />
        {labels.map(([value, label]) => (
          <Tabs.Tab
            key={value}
            value={value}
            className="relative z-10 flex h-11 shrink-0 flex-auto cursor-pointer items-center justify-center gap-1.5 rounded-[9px] px-2 font-semibold whitespace-nowrap text-ink-2 transition-[color] duration-200 ease-out group-has-[:focus-visible]/tabs:transition-none hover:text-ink data-[active]:text-ink sm:h-9 sm:flex-none sm:px-4"
          >
            {label}
            {counts?.[value] ? (
              <span className="font-medium text-ink-3 tabular-nums">{counts[value]}</span>
            ) : null}
          </Tabs.Tab>
        ))}
      </Tabs.List>
      {labels.map(([value]) => (
        <Tabs.Panel key={value} value={value} className="outline-none" keepMounted>
          {panels[value]}
        </Tabs.Panel>
      ))}
    </Tabs.Root>
  );
}
