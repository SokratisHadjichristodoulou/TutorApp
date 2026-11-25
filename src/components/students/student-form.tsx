"use client";

import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogActions, FormError } from "@/components/ui/dialog";
import { Field, Input, Segmented, Select, Textarea } from "@/components/ui/field";
import { saveStudent } from "@/lib/actions/students";
import { studentHref } from "@/lib/links";
import type { Billing } from "@/lib/db/schema";
import { formatMoney, moneyInput } from "@/lib/money";

export type StudentFormValues = {
  id: string;
  name: string;
  subject: string | null;
  parentId: string | null;
  parentName: string | null;
  parentEmail: string | null;
  parentPhone: string | null;
  rateCents: number | null;
  lessonMinutes: number | null;
  meetingUrl: string | null;
  notes: string | null;
  billing: Billing;
  monthlyCents: number | null;
};

/** A parent the tutor already has, offered when adding a brother or sister. */
export type ParentOption = {
  id: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  studentNames: string[];
};

export type TutorDefaults = {
  currency: string;
  rateCents: number;
  lessonMinutes: number;
  parents: ParentOption[];
};

function parentLabel(parent: ParentOption): string {
  const children = parent.studentNames.join(", ");
  if (parent.name) return children ? `${parent.name} (parent of ${children})` : parent.name;
  return children ? `Parent of ${children}` : (parent.email ?? parent.phone ?? "Parent");
}

const LENGTHS = [30, 45, 60, 75, 90, 120];

/** What a new student's form starts with, when they come from a request. */
export type StudentStart = Partial<
  Pick<StudentFormValues, "name" | "subject" | "parentName" | "parentEmail" | "parentPhone" | "lessonMinutes" | "notes">
>;

export function StudentDialog({
  open,
  onOpenChange,
  student,
  defaults,
  start,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  student?: StudentFormValues;
  defaults: TutorDefaults;
  /** Fills in the form for a new student. Ignored when editing. */
  start?: StudentStart;
  /** Called with the new student's id instead of opening their page. */
  onSaved?: (id: string) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange} title={student ? "Edit details" : "Add a student"} wide>
      {/* The form mounts with the dialog, so it always starts from the current values. */}
      <StudentForm student={student} defaults={defaults} start={start} onSaved={onSaved} onClose={() => onOpenChange(false)} />
    </Dialog>
  );
}

function StudentForm({
  student,
  defaults,
  start,
  onSaved,
  onClose,
}: {
  student?: StudentFormValues;
  defaults: TutorDefaults;
  start?: StudentStart;
  onSaved?: (id: string) => void;
  onClose: () => void;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  // Brothers and sisters share one parent, and so one parent page and one bill.
  const [parentChoice, setParentChoice] = useState(student?.parentId ?? "new");
  const [parentName, setParentName] = useState(student?.parentName ?? start?.parentName ?? "");
  const [parentPhone, setParentPhone] = useState(student?.parentPhone ?? start?.parentPhone ?? "");
  const [parentEmail, setParentEmail] = useState(student?.parentEmail ?? start?.parentEmail ?? "");

  // Per lesson charges each logged lesson. Monthly adds one fixed fee a month; single lessons
  // can still be charged on top when the tutor ticks the box while logging them.
  const [billing, setBilling] = useState<Billing>(student?.billing ?? "lesson");
  const startsMonthly = billing === "month" && student?.billing !== "month";

  function chooseParent(choice: string) {
    setParentChoice(choice);
    const parent = defaults.parents.find((p) => p.id === choice);
    setParentName(parent?.name ?? "");
    setParentPhone(parent?.phone ?? "");
    setParentEmail(parent?.email ?? "");
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setError(null);
    startTransition(async () => {
      const result = await saveStudent(student?.id ?? null, form);
      if (!result.ok) return setError(result.error);
      onClose();
      if (student) {
        toast.success("Details saved");
      } else if (onSaved) {
        onSaved(result.data.id);
      } else {
        toast.success("Student added");
        router.push(studentHref(result.data.id));
      }
    });
  }

  const minutes = student ? student.lessonMinutes : (start?.lessonMinutes ?? null);
  const lengths = minutes && !LENGTHS.includes(minutes) ? [...LENGTHS, minutes].sort((a, b) => a - b) : LENGTHS;
  const others = defaults.parents.filter((p) => p.id !== student?.parentId);
  const shared = defaults.parents.find((p) => p.id === parentChoice);
  const sharedWith = shared?.studentNames.filter((name) => name !== student?.name) ?? [];

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <FormError message={error} />

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Student's name" htmlFor="st-name">
          <Input id="st-name" name="name" required maxLength={80} defaultValue={student?.name ?? start?.name ?? ""} autoComplete="off" autoFocus={!student} />
        </Field>
        <Field label="Subject" htmlFor="st-subject" optional>
          <Input id="st-subject" name="subject" maxLength={80} defaultValue={student?.subject ?? start?.subject ?? ""} autoComplete="off" placeholder="Maths, Year 10" />
        </Field>
      </div>

      <fieldset className="rounded-control border border-line p-3 sm:p-4">
        <legend className="px-1 text-meta font-semibold text-ink-2">Parent or guardian</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          {defaults.parents.length > 0 ? (
            <Field
              label="Parent"
              htmlFor="st-parent-choice"
              className="sm:col-span-2"
              hint={
                sharedWith.length > 0
                  ? `Shared with ${sharedWith.join(", ")}: they get one page and one bill, and changes here apply to both.`
                  : "Pick an existing parent to add a brother or sister to their page."
              }
            >
              <Select
                id="st-parent-choice"
                name="parentChoice"
                value={parentChoice}
                onChange={(event) => chooseParent(event.target.value)}
              >
                {student?.parentId ? (
                  <option value={student.parentId}>
                    {parentLabel(defaults.parents.find((p) => p.id === student.parentId) ?? { id: student.parentId, name: student.parentName, email: null, phone: null, studentNames: [student.name] })}
                  </option>
                ) : null}
                <option value="new">A new parent</option>
                {others.map((parent) => (
                  <option key={parent.id} value={parent.id}>
                    {parentLabel(parent)}
                  </option>
                ))}
              </Select>
            </Field>
          ) : (
            <input type="hidden" name="parentChoice" value={parentChoice} />
          )}
          <Field label="Name" htmlFor="st-parent" optional className="sm:col-span-2">
            <Input id="st-parent" name="parentName" maxLength={80} value={parentName} onChange={(event) => setParentName(event.target.value)} autoComplete="off" />
          </Field>
          <Field label="Mobile (WhatsApp)" htmlFor="st-phone" optional hint="With the country code.">
            <Input id="st-phone" name="parentPhone" type="tel" inputMode="tel" maxLength={32} value={parentPhone} onChange={(event) => setParentPhone(event.target.value)} autoComplete="off" placeholder="+31 6 1234 5678" />
          </Field>
          <Field label="Email" htmlFor="st-email" optional>
            <Input id="st-email" name="parentEmail" type="email" inputMode="email" maxLength={160} value={parentEmail} onChange={(event) => setParentEmail(event.target.value)} autoComplete="off" />
          </Field>
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-4 rounded-control border border-line p-3 sm:p-4">
        <legend className="px-1 text-meta font-semibold text-ink-2">How you charge</legend>
        <Segmented
          name="billing"
          label="How you charge"
          value={billing}
          onChange={setBilling}
          options={[
            { value: "lesson", label: "Per lesson" },
            { value: "month", label: "Monthly fee" },
          ]}
        />
        <p className="-mt-2 text-meta text-ink-2">
          {billing === "lesson"
            ? "Each lesson you log is added to the bill at the hourly rate."
            : "One fixed amount is added at the start of each month. Lessons are not charged one by one, but you can still charge a single lesson when you log it."}
        </p>

        {billing === "month" ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={`Monthly fee (${defaults.currency})`} htmlFor="st-monthly">
              <Input
                id="st-monthly"
                name="monthly"
                inputMode="decimal"
                autoComplete="off"
                required
                defaultValue={moneyInput(student?.monthlyCents)}
                placeholder="160"
              />
            </Field>
            {startsMonthly ? (
              <Field label="First fee" htmlFor="st-start" hint="You can delete or change a fee later on the Payments tab.">
                <Select id="st-start" name="startMonth" defaultValue="this">
                  <option value="this">This month, straight away</option>
                  <option value="next">From next month</option>
                </Select>
              </Field>
            ) : null}
          </div>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label={billing === "month" ? `Rate for extra lessons (${defaults.currency} an hour)` : `Hourly rate (${defaults.currency})`}
            htmlFor="st-rate"
            optional
            hint={`Leave empty to use your usual ${formatMoney(defaults.rateCents, defaults.currency)}.`}
          >
            <Input id="st-rate" name="rate" inputMode="decimal" autoComplete="off" defaultValue={moneyInput(student?.rateCents)} placeholder={moneyInput(defaults.rateCents)} />
          </Field>
          <Field label="Lesson length" htmlFor="st-minutes">
            <Select id="st-minutes" name="lessonMinutes" defaultValue={minutes ?? ""}>
              <option value="">My usual ({defaults.lessonMinutes} minutes)</option>
              {lengths.map((value) => (
                <option key={value} value={value}>
                  {value} minutes
                </option>
              ))}
            </Select>
          </Field>
        </div>
      </fieldset>

      <Field label="Meeting link for this student" htmlFor="st-link" optional hint="Leave empty to use your own meeting link.">
        <Input id="st-link" name="meetingUrl" type="text" autoCapitalize="none" spellCheck={false} inputMode="url" autoComplete="off" placeholder="https://" defaultValue={student?.meetingUrl ?? ""} />
      </Field>

      <Field label="Private notes" htmlFor="st-notes" optional hint="Only you can see these.">
        <Textarea id="st-notes" name="notes" rows={3} maxLength={4000} defaultValue={student?.notes ?? start?.notes ?? ""} placeholder="Goals, exam board, what works for them" />
      </Field>

      <DialogActions>
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" loading={pending}>
          {student ? "Save details" : "Add student"}
        </Button>
      </DialogActions>
    </form>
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
