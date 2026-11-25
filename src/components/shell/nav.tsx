"use client";

import clsx from "clsx";
import { CalendarDays, ClipboardList, IdCard, Inbox, LogOut, Presentation, Settings, Users, Wallet } from "lucide-react";
import Link from "@/components/link";
import { usePathname } from "next/navigation";
import { Menu, MenuContent, MenuItem, MenuLabel, MenuLink, MenuSeparator, MenuTrigger } from "@/components/ui/menu";
import { signOut } from "@/lib/actions/settings";
import { initials } from "@/lib/hues";

const destinations = [
  { href: "/today", label: "Today", icon: ClipboardList },
  { href: "/schedule", label: "Schedule", icon: CalendarDays },
  { href: "/students", label: "Students", icon: Users },
  { href: "/payments", label: "Payments", icon: Wallet },
  { href: "/whiteboard", label: "Whiteboard", icon: Presentation },
];

function isCurrent(pathname: string, href: string) {
  // One student's page (/student) belongs under Students.
  if (href === "/students" && pathname === "/student") return true;
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** The green rail on wide screens. */
export function RailNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Main" className="flex flex-col gap-1 px-3">
      {destinations.map(({ href, label, icon: Icon }) => {
        const current = isCurrent(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={current ? "page" : undefined}
            className={clsx(
              "flex h-10 items-center gap-3 rounded-control px-3 font-semibold select-none [-webkit-touch-callout:none] focus-visible:outline-rail-ink",
              current
                ? "bg-rail-active text-rail-ink"
                : "text-rail-ink-2 hover:bg-rail-hover hover:text-rail-ink",
            )}
          >
            <Icon className="size-[18px]" aria-hidden="true" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

/** The tab bar on phones and tablets. */
export function TabBar() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      <ul className="mx-auto grid max-w-lg grid-cols-5">
        {destinations.map(({ href, label, icon: Icon }) => {
          const current = isCurrent(pathname, href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={current ? "page" : undefined}
                className={clsx(
                  // A long press on a tab must not select its label or open the link preview.
                  "flex h-16 flex-col items-center justify-center gap-1 text-meta font-semibold select-none [-webkit-touch-callout:none] transition-[scale] duration-150 ease-out active:scale-[0.96]",
                  current ? "text-primary" : "text-ink-3",
                )}
              >
                <span
                  className={clsx(
                    "flex h-7 w-14 items-center justify-center rounded-full",
                    current && "bg-done-soft",
                  )}
                >
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function AccountMenu({
  name,
  email,
  compact,
}: {
  name: string;
  email: string;
  compact?: boolean;
}) {
  return (
    <Menu>
      <MenuTrigger
        aria-label={compact ? `Account: ${name}` : undefined}
        className={clsx(
          "flex cursor-pointer items-center gap-3 rounded-control text-left transition-[background-color,scale] duration-150 ease-out hover:bg-rail-hover focus-visible:outline-rail-ink active:scale-[0.98] data-[popup-open]:bg-rail-hover",
          compact ? "size-11 justify-center" : "w-full p-2",
        )}
      >
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-rail-active text-meta font-bold text-rail-ink">
          {initials(name)}
        </span>
        {compact ? null : (
          <span className="min-w-0">
            <span dir="auto" className="block truncate text-left font-semibold text-rail-ink">{name}</span>
            <span className="block truncate text-meta text-rail-ink-2">{email}</span>
          </span>
        )}
      </MenuTrigger>
      <MenuContent align={compact ? "end" : "start"} side={compact ? "bottom" : "top"}>
        {compact ? <MenuLabel>{email}</MenuLabel> : null}
        <MenuLink render={<Link href="/profile" />}>
          <IdCard aria-hidden="true" />
          Public profile
        </MenuLink>
        <MenuLink render={<Link href="/requests" />}>
          <Inbox aria-hidden="true" />
          Requests
        </MenuLink>
        <MenuSeparator />
        <MenuLink render={<Link href="/settings" />}>
          <Settings aria-hidden="true" />
          Settings
        </MenuLink>
        <MenuSeparator />
        <MenuItem onClick={() => signOut()}>
          <LogOut aria-hidden="true" />
          Sign out
        </MenuItem>
      </MenuContent>
    </Menu>
  );
}
