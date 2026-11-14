"use client";

import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogActions, FormError } from "@/components/ui/dialog";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { saveStudent } from "@/lib/actions/students";
import { formatMoney, moneyInput } from "@/lib/money";

export type StudentFormValues = {
  id: string;
  name: string;
  subject: string | null;
  parentName: string | null;
  parentEmail: string | null;
  parentPhone: string | null;
  rateCents: number | null;
  lessonMinutes: number | null;
  meetingUrl: string | null;
  notes: string | null;
};

export type TutorDefaults = { currency: string; rateCents: number; lessonMinutes: number };

const LENGTHS = [30, 45, 60, 75, 90, 120];

export function StudentDialog({
  open,
  onOpenChange,
  student,
  defaults,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  student?: StudentFormValues;
  defaults: TutorDefaults;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setError(null);
    startTransition(async () => {
      const result = await saveStudent(student?.id ?? null, form);
      if (!result.ok) return setError(result.error);
      onOpenChange(false);
      if (student) {
        toast.success("Details saved");
      } else {
        toast.success("Student added");
        router.push(`/students/${result.data.id}`);
      }
    });
  }

  const lengths =
    student?.lessonMinutes && !LENGTHS.includes(student.lessonMinutes)
      ? [...LENGTHS, student.lessonMinutes].sort((a, b) => a - b)
      : LENGTHS;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) setError(null);
        onOpenChange(next);
      }}
      title={student ? "Edit details" : "Add a student"}
      wide
    >
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <FormError message={error} />

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Student's name" htmlFor="st-name">
            <Input id="st-name" name="name" required maxLength={80} defaultValue={student?.name ?? ""} autoComplete="off" autoFocus={!student} />
          </Field>
          <Field label="Subject" htmlFor="st-subject" optional>
            <Input id="st-subject" name="subject" maxLength={80} defaultValue={student?.subject ?? ""} autoComplete="off" placeholder="Maths, Year 10" />
          </Field>
        </div>

        <fieldset className="rounded-control border border-line p-3 sm:p-4">
          <legend className="px-1 text-meta font-semibold text-ink-2">Parent or guardian</legend>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name" htmlFor="st-parent" optional className="sm:col-span-2">
              <Input id="st-parent" name="parentName" maxLength={80} defaultValue={student?.parentName ?? ""} autoComplete="off" />
            </Field>
            <Field label="Mobile (WhatsApp)" htmlFor="st-phone" optional hint="With the country code.">
              <Input id="st-phone" name="parentPhone" type="tel" inputMode="tel" maxLength={32} defaultValue={student?.parentPhone ?? ""} autoComplete="off" placeholder="+31 6 1234 5678" />
            </Field>
            <Field label="Email" htmlFor="st-email" optional>
              <Input id="st-email" name="parentEmail" type="email" inputMode="email" maxLength={160} defaultValue={student?.parentEmail ?? ""} autoComplete="off" />
            </Field>
          </div>
        </fieldset>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label={`Hourly rate (${defaults.currency})`}
            htmlFor="st-rate"
            optional
            hint={`Leave empty to use your usual ${formatMoney(defaults.rateCents, defaults.currency)}.`}
          >
            <Input id="st-rate" name="rate" inputMode="decimal" autoComplete="off" defaultValue={moneyInput(student?.rateCents)} placeholder={moneyInput(defaults.rateCents)} />
          </Field>
          <Field label="Lesson length" htmlFor="st-minutes">
            <Select id="st-minutes" name="lessonMinutes" defaultValue={student?.lessonMinutes ?? ""}>
              <option value="">My usual ({defaults.lessonMinutes} minutes)</option>
              {lengths.map((value) => (
                <option key={value} value={value}>
                  {value} minutes
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <Field label="Meeting link for this student" htmlFor="st-link" optional hint="Leave empty to use your own meeting link.">
          <Input id="st-link" name="meetingUrl" type="text" autoCapitalize="none" spellCheck={false} inputMode="url" autoComplete="off" placeholder="https://" defaultValue={student?.meetingUrl ?? ""} />
        </Field>

        <Field label="Private notes" htmlFor="st-notes" optional hint="Only you can see these.">
          <Textarea id="st-notes" name="notes" rows={3} maxLength={4000} defaultValue={student?.notes ?? ""} placeholder="Goals, exam board, what works for them" />
        </Field>

        <DialogActions>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" loading={pending}>
            {student ? "Save details" : "Add student"}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}

/** The "Add student" button with its dialog. `autoOpen` is for links that land with ?new=1. */
export function AddStudentButton({
  defaults,
  autoOpen,
  size,
  variant,
}: {
  defaults: TutorDefaults;
  autoOpen?: boolean;
  size?: "md" | "lg";
  variant?: "primary" | "secondary";
}) {
  const [open, setOpen] = useState(Boolean(autoOpen));
  return (
    <>
      <Button size={size} variant={variant} icon={<Plus className="size-4" aria-hidden="true" />} onClick={() => setOpen(true)}>
        Add student
      </Button>
      <StudentDialog open={open} onOpenChange={setOpen} defaults={defaults} />
    </>
  );
}
