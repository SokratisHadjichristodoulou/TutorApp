"use client";

import clsx from "clsx";
import { MoreHorizontal, Trash2 } from "lucide-react";
import { useTransition } from "react";
import { toast } from "sonner";
import { IconButton } from "@/components/ui/button";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/components/ui/menu";
import { MoneyStamp } from "@/components/ui/stamps";
import { deleteTransaction } from "@/lib/actions/money";
import type { ChargeState } from "@/lib/ledger";

export type StatementLine = {
  id: string;
  type: "lesson" | "charge" | "payment";
  dateLabel: string;
  title: string;
  detail: string | null;
  amount: string;
  remaining: string | null;
  state: ChargeState | null;
};

/** Every charge and payment, newest first. Payments and extra charges can be removed here. */
export function Statement({ lines, readOnly }: { lines: StatementLine[]; readOnly?: boolean }) {
  // A date from another year ("14 Nov 2025") needs a wider column than "14 Nov".
  const longDates = lines.some((line) => /\d{4}$/.test(line.dateLabel));
  return (
    <ul>
      {lines.map((line) => (
        <li
          key={`${line.type}-${line.id}`}
          className={clsx(
            "sep flex items-center gap-3 px-4 py-2.5 sm:px-5",
            // The hairline starts where the title does, past the date column.
            longDates ? "sm:[--sep-inset-sm:8rem]" : "sm:[--sep-inset-sm:6.75rem]",
          )}
        >
          {/* The date has its own column from 640px up. On a phone that column goes and the date
              sits under the title, so neither the title nor the amount is squeezed. */}
          <span
            className={clsx(
              "hidden shrink-0 whitespace-nowrap text-ink-2 tabular-nums sm:block",
              longDates ? "w-24" : "w-[4.75rem]",
            )}
          >
            {line.dateLabel}
          </span>
          <span className="min-w-0 flex-1">
            <span dir="auto" className="line-clamp-2 text-left font-semibold">
              {line.title}
            </span>
            <span className="block truncate text-ink-2">
              <span className="tabular-nums sm:hidden">
                {line.dateLabel}
                {line.detail ? " · " : null}
              </span>
              {line.detail ? <bdi>{line.detail}</bdi> : null}
            </span>
          </span>
          {line.state ? (
            <MoneyStamp
              state={line.state}
              amount={line.state === "part" ? (line.remaining ?? undefined) : undefined}
              className="hidden sm:inline-flex"
            />
          ) : null}
          {/* An amount is never cut or wrapped: a long one takes its room from the title. */}
          <span
            className={clsx(
              "shrink-0 text-right font-semibold whitespace-nowrap tabular-nums sm:min-w-24",
              line.type === "payment" && "text-done",
            )}
          >
            {line.type === "payment" ? `− ${line.amount}` : line.amount}
          </span>
          {readOnly ? null : line.type === "lesson" ? (
            <span className="size-11 shrink-0 sm:size-9" aria-hidden="true" />
          ) : (
            <RemoveLine line={line} />
          )}
        </li>
      ))}
    </ul>
  );
}

function RemoveLine({ line }: { line: StatementLine }) {
  const [pending, startTransition] = useTransition();
  return (
    <Menu>
      <MenuTrigger
        render={
          <IconButton label={`More for ${line.title}, ${line.dateLabel}`} disabled={pending}>
            <MoreHorizontal className="size-5" aria-hidden="true" />
          </IconButton>
        }
      />
      <MenuContent>
        <MenuItem
          danger
          onClick={() =>
            startTransition(async () => {
              const result = await deleteTransaction(line.id);
              if (!result.ok) toast.error(result.error);
              else toast.success(line.type === "payment" ? "Payment removed" : "Charge removed");
            })
          }
        >
          <Trash2 aria-hidden="true" />
          Remove this {line.type}
        </MenuItem>
      </MenuContent>
    </Menu>
  );
}
