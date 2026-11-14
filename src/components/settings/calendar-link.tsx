"use client";

import { RefreshCw } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/field";
import { CopyButton } from "@/components/workspace/buttons";
import { rotateCalendarLink } from "@/lib/actions/settings";

export function CalendarLink({ url }: { url: string }) {
  const [confirming, setConfirming] = useState(false);
  const [pending, startTransition] = useTransition();
  return (
    <>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          readOnly
          value={url}
          aria-label="Calendar address"
          onFocus={(event) => event.currentTarget.select()}
          className="min-w-0 flex-1 text-ink-2"
        />
        <CopyButton text={url} done="Address copied">
          Copy address
        </CopyButton>
      </div>
      <Button
        variant="ghost"
        size="sm"
        className="mt-3 -ml-3"
        icon={<RefreshCw className="size-4" aria-hidden="true" />}
        onClick={() => setConfirming(true)}
      >
        Make a new address
      </Button>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="Make a new calendar address?"
        confirmLabel="Make a new address"
        pending={pending}
        onConfirm={() =>
          startTransition(async () => {
            const result = await rotateCalendarLink();
            if (!result.ok) {
              toast.error(result.error);
              return;
            }
            setConfirming(false);
            toast.success("New address ready. Subscribe to it again in your calendar.");
          })
        }
      >
        <p>Calendars that use the current address stop updating. Do this if someone else got hold of it.</p>
      </ConfirmDialog>
    </>
  );
}
