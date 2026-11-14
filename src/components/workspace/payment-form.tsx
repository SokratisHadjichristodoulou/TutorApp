"use client";

import { useState, useTransition, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogActions, FormError } from "@/components/ui/dialog";
import { Field, Input, Segmented, Select } from "@/components/ui/field";
import { addTransaction } from "@/lib/actions/money";
import { formatMoney, moneyInput, parseMoney } from "@/lib/money";
import { useWorkspace, type PaymentPrefill } from "./workspace";

const METHODS = ["Bank transfer", "Cash", "Card", "Revolut", "PayPal", "Other"];

export function PaymentDialog({
  open,
  onClose,
  prefill,
}: {
  open: boolean;
  onClose: () => void;
  prefill: PaymentPrefill;
}) {
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => !next && onClose()}
      title={prefill.kind === "charge" ? "Add a charge" : "Record a payment"}
    >
      <PaymentForm key={JSON.stringify(prefill)} prefill={prefill} onClose={onClose} />
    </Dialog>
  );
}

function PaymentForm({ prefill, onClose }: { prefill: PaymentPrefill; onClose: () => void }) {
  const ws = useWorkspace();
  const [kind, setKind] = useState<"payment" | "charge">(prefill.kind ?? "payment");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const fixedStudent = prefill.studentId ? ws.studentById(prefill.studentId) : undefined;

  if (ws.students.length === 0) {
    return <p className="pb-6 text-ink-2">Add a student first, then you can record their payments.</p>;
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    form.set("kind", kind);
    const amount = parseMoney(String(form.get("amount") ?? ""));
    setError(null);
    startTransition(async () => {
      const result = await addTransaction(form);
      if (!result.ok) return setError(result.error);
      const label = amount ? formatMoney(amount, ws.currency) : "";
      toast.success(kind === "payment" ? `Payment of ${label} recorded` : `Charge of ${label} added`);
      // If this payment clears the balance, the student's "Paid up" stamp lands as the dialog leaves.
      if (kind === "payment") ws.markLanded("balance", String(form.get("studentId") ?? ""));
      onClose();
    });
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <FormError message={error} />

      <Segmented
        name="kindChoice"
        label="Type"
        value={kind}
        onChange={setKind}
        options={[
          { value: "payment", label: "Payment received" },
          { value: "charge", label: "Extra charge" },
        ]}
      />

      {fixedStudent ? (
        <input type="hidden" name="studentId" value={fixedStudent.id} />
      ) : (
        <Field label="Student" htmlFor="pay-student">
          <Select id="pay-student" name="studentId" required defaultValue={ws.students[0]?.id}>
            {ws.students.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </Select>
        </Field>
      )}

      <div className="grid grid-cols-2 gap-3">
        <Field label={`Amount (${ws.currency})`} htmlFor="pay-amount">
          <Input
            id="pay-amount"
            name="amount"
            inputMode="decimal"
            autoComplete="off"
            required
            autoFocus
            defaultValue={prefill.amountCents && prefill.amountCents > 0 ? moneyInput(prefill.amountCents) : ""}
          />
        </Field>
        <Field label="Date" htmlFor="pay-day">
          <Input id="pay-day" name="day" type="date" required defaultValue={ws.today} max={ws.today} />
        </Field>
      </div>

      {kind === "payment" ? (
        <Field label="Paid by" htmlFor="pay-method">
          <Select id="pay-method" name="method" defaultValue={METHODS[0]}>
            {METHODS.map((method) => (
              <option key={method} value={method}>
                {method}
              </option>
            ))}
          </Select>
        </Field>
      ) : null}

      <Field
        label={kind === "payment" ? "Note" : "What it is for"}
        htmlFor="pay-note"
        optional={kind === "payment"}
        hint={kind === "charge" ? "For example a textbook, or a balance carried over. The parent sees this." : undefined}
      >
        <Input id="pay-note" name="note" maxLength={200} autoComplete="off" required={kind === "charge"} />
      </Field>

      <DialogActions>
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" loading={pending}>
          {kind === "payment" ? "Record payment" : "Add charge"}
        </Button>
      </DialogActions>
    </form>
  );
}
