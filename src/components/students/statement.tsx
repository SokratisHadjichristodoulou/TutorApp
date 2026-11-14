"use client";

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
  return (
    <ul>
      {lines.map((line) => (
        <li
          key={`${line.type}-${line.id}`}
          className="flex items-center gap-3 border-b border-line px-4 py-3 last:border-b-0 sm:px-5"
        >
          <span className="w-[4.75rem] shrink-0 text-ink-2 tabular-nums">{line.dateLabel}</span>
          <span className="min-w-0 flex-1">
            <span className="block truncate font-semibold">{line.title}</span>
            {line.detail ? <span className="block truncate text-ink-2">{line.detail}</span> : null}
          </span>
          {line.state ? (
            <MoneyStamp
              state={line.state}
              amount={line.state === "part" ? (line.remaining ?? undefined) : undefined}
              className="hidden sm:inline-flex"
            />
          ) : null}
          <span
            className={
              line.type === "payment"
                ? "w-24 shrink-0 text-right font-semibold text-done tabular-nums"
                : "w-24 shrink-0 text-right font-semibold tabular-nums"
            }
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
