"use client";

import { Dialog as Base } from "@base-ui/react/dialog";
import clsx from "clsx";
import { X } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "./button";

export function Dialog({
  open,
  onOpenChange,
  title,
  description,
  wide,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: ReactNode;
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <Base.Root open={open} onOpenChange={(next) => onOpenChange(next)}>
      <Base.Portal>
        <Base.Backdrop className="dialog-backdrop z-40" />
        <Base.Popup className="dialog-popup" data-wide={wide || undefined}>
          <div className="flex items-start justify-between gap-4 px-5 pt-5 pb-4 sm:px-6">
            <div className="min-w-0">
              <Base.Title className="text-title font-bold text-ink">{title}</Base.Title>
              {description ? (
                <Base.Description className="mt-1 text-ink-2">{description}</Base.Description>
              ) : null}
            </div>
            <Base.Close
              aria-label="Close"
              className="-mt-1.5 -mr-2 inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-control text-ink-2 transition-[scale,background-color,color] duration-150 ease-out hover:bg-sunken hover:text-ink active:scale-[0.95] sm:size-9"
            >
              <X className="size-5" aria-hidden="true" />
            </Base.Close>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 sm:px-6">
            {children}
          </div>
        </Base.Popup>
      </Base.Portal>
    </Base.Root>
  );
}

/** Stays in view at the foot of a long form. */
export function DialogActions({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={clsx(
        "sticky bottom-0 -mx-5 mt-6 flex flex-col-reverse gap-2 border-t border-line bg-surface px-5 py-4 sm:-mx-6 sm:flex-row sm:justify-end sm:px-6",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function FormError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-control border border-due-line bg-due-soft px-3 py-2.5 text-due">
      {message}
    </p>
  );
}

/** Asks before something that cannot be undone. */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  children,
  confirmLabel,
  onConfirm,
  pending,
  secondary,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  children: ReactNode;
  confirmLabel: string;
  onConfirm: () => void;
  pending?: boolean;
  secondary?: { label: string; onClick: () => void };
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange} title={title}>
      <div className="text-ink-2">{children}</div>
      <DialogActions>
        <Button variant="secondary" onClick={() => onOpenChange(false)}>
          Keep it
        </Button>
        {secondary ? (
          <Button variant="secondary" className="text-due" onClick={secondary.onClick} disabled={pending}>
            {secondary.label}
          </Button>
        ) : null}
        <Button variant="danger" onClick={onConfirm} loading={pending}>
          {confirmLabel}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
