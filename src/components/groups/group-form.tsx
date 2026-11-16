"use client";

import { Pencil, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogActions, FormError } from "@/components/ui/dialog";
import { Field, Input, Select } from "@/components/ui/field";
import { StudentDot } from "@/components/ui/student";
import { saveGroup } from "@/lib/actions/groups";
import { groupHref } from "@/lib/links";
import { moneyInput } from "@/lib/money";

export type GroupFormValues = {
  id: string;
  name: string;
  subject: string | null;
  priceCents: number;
  lessonMinutes: number | null;
  meetingUrl: string | null;
  memberIds: string[];
};

/** What the form offers: the tutor's active students, and their usual lesson. */
export type GroupDefaults = {
  currency: string;
  lessonMinutes: number;
  students: { id: string; name: string; hue: number; subject: string | null }[];
};

const LENGTHS = [30, 45, 60, 75, 90, 120];

export function GroupDialog({
  open,
  onOpenChange,
  group,
  defaults,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  group?: GroupFormValues;
  defaults: GroupDefaults;
}) {
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={group ? "Edit group" : "New group"}
      description={
        group ? undefined : "Students who take the same course. You schedule their lessons once, with one meeting link, and each student pays the same."
      }
      wide
    >
      <GroupForm group={group} defaults={defaults} onClose={() => onOpenChange(false)} />
    </Dialog>
  );
}

function GroupForm({
  group,
  defaults,
  onClose,
}: {
  group?: GroupFormValues;
  defaults: GroupDefaults;
  onClose: () => void;
}) {
  const router = useRouter();
  const [chosen, setChosen] = useState<string[]>(group?.memberIds ?? []);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function toggle(id: string, on: boolean) {
    setChosen((now) => (on ? [...now, id] : now.filter((x) => x !== id)));
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setError(null);
    startTransition(async () => {
      const result = await saveGroup(group?.id ?? null, form);
      if (!result.ok) return setError(result.error);
      onClose();
      if (group) {
        toast.success("Group saved");
      } else {
        toast.success("Group made");
        router.push(groupHref(result.data.id));
      }
    });
  }

  const lengths =
    group?.lessonMinutes && !LENGTHS.includes(group.lessonMinutes)
      ? [...LENGTHS, group.lessonMinutes].sort((a, b) => a - b)
      : LENGTHS;
  const leaving = group ? group.memberIds.filter((id) => !chosen.includes(id)).length : 0;
  const joining = group ? chosen.filter((id) => !group.memberIds.includes(id)).length : 0;

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <FormError message={error} />

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Group name" htmlFor="gr-name">
          <Input
            id="gr-name"
            name="name"
            required
            maxLength={80}
            autoComplete="off"
            defaultValue={group?.name ?? ""}
            placeholder="GCSE Maths, Tuesdays"
            autoFocus={!group}
          />
        </Field>
        <Field label="Course or subject" htmlFor="gr-subject" optional>
          <Input id="gr-subject" name="subject" maxLength={80} autoComplete="off" defaultValue={group?.subject ?? ""} />
        </Field>
      </div>

      <fieldset>
        <legend className="mb-1.5 flex w-full items-baseline justify-between font-semibold">
          <span>Students</span>
          <span className="text-meta font-normal text-ink-2 tabular-nums">{chosen.length} chosen</span>
        </legend>
        {defaults.students.length === 0 ? (
          <p className="rounded-control border border-dashed border-line-strong px-3 py-2.5 text-ink-2">
            Add your students first, then put them in a group.
          </p>
        ) : (
          <ul className="max-h-64 overflow-y-auto rounded-control border border-line">
            {defaults.students.map((s) => (
              <li key={s.id} className="border-b border-line last:border-b-0">
                <label className="flex cursor-pointer items-center gap-3 px-3 py-2.5 hover:bg-sunken">
                  <input
                    type="checkbox"
                    name="member"
                    value={s.id}
                    checked={chosen.includes(s.id)}
                    onChange={(event) => toggle(s.id, event.target.checked)}
                    className="size-5 shrink-0 cursor-pointer accent-primary"
                  />
                  <StudentDot hue={s.hue} />
                  <span dir="auto" className="min-w-0 flex-1 truncate font-semibold">
                    {s.name}
                  </span>
                  {s.subject ? (
                    <span dir="auto" className="truncate text-ink-2">
                      {s.subject}
                    </span>
                  ) : null}
                </label>
              </li>
            ))}
          </ul>
        )}
        {group && (joining > 0 || leaving > 0) ? (
          <p className="mt-1.5 text-meta text-ink-2">
            {[
              joining > 0 ? `${joining === 1 ? "The new student joins" : "The new students join"} the group's lessons still to come.` : null,
              leaving > 0 ? `${leaving === 1 ? "A student who leaves keeps" : "Students who leave keep"} past lessons, not the ones still to come.` : null,
            ]
              .filter(Boolean)
              .join(" ")}
          </p>
        ) : null}
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label={`Price per student (${defaults.currency})`}
          htmlFor="gr-price"
          hint="What each student pays for one lesson. It goes on each parent's bill."
        >
          <Input
            id="gr-price"
            name="price"
            required
            inputMode="decimal"
            autoComplete="off"
            defaultValue={group ? moneyInput(group.priceCents) : ""}
            placeholder="25"
          />
        </Field>
        <Field label="Lesson length" htmlFor="gr-minutes">
          <Select id="gr-minutes" name="lessonMinutes" defaultValue={group?.lessonMinutes ?? ""}>
            <option value="">My usual ({defaults.lessonMinutes} minutes)</option>
            {lengths.map((value) => (
              <option key={value} value={value}>
                {value} minutes
              </option>
            ))}
          </Select>
        </Field>
      </div>

      <Field
        label="Meeting link for the group"
        htmlFor="gr-link"
        optional
        hint={
          group
            ? "Every student's page shows it as the Join button. A new link also reaches the lessons already scheduled."
            : "Every student's page shows it as the Join button, so you don't send it to each of them. Leave empty to use your own link."
        }
      >
        <Input
          id="gr-link"
          name="meetingUrl"
          type="text"
          autoCapitalize="none"
          spellCheck={false}
          inputMode="url"
          autoComplete="off"
          placeholder="https://"
          defaultValue={group?.meetingUrl ?? ""}
        />
      </Field>

      <DialogActions>
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" loading={pending}>
          {group ? "Save group" : "Make group"}
        </Button>
      </DialogActions>
    </form>
  );
}

export function NewGroupButton({
  defaults,
  variant = "secondary",
  size,
}: {
  defaults: GroupDefaults;
  variant?: "primary" | "secondary" | "ghost";
  size?: "sm" | "md";
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant={variant} size={size} icon={<Plus className="size-4" aria-hidden="true" />} onClick={() => setOpen(true)}>
        New group
      </Button>
      <GroupDialog open={open} onOpenChange={setOpen} defaults={defaults} />
    </>
  );
}

export function EditGroupButton({ group, defaults }: { group: GroupFormValues; defaults: GroupDefaults }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="secondary" icon={<Pencil className="size-4" aria-hidden="true" />} onClick={() => setOpen(true)}>
        Edit group
      </Button>
      <GroupDialog open={open} onOpenChange={setOpen} group={group} defaults={defaults} />
    </>
  );
}
