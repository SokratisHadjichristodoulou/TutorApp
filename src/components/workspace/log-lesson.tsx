"use client";

import { useState, useTransition, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogActions, FormError } from "@/components/ui/dialog";
import { Field, Input, Segmented, Textarea } from "@/components/ui/field";
import { logLesson } from "@/lib/actions/lessons";
import { moneyInput } from "@/lib/money";
import { lessonMessage } from "@/lib/share";
import type { LessonLite } from "./types";
import { useWorkspace } from "./workspace";

type Outcome = "completed" | "missed" | "cancelled";

export function LogLessonDialog({
  open,
  onClose,
  lesson,
  outcome,
}: {
  open: boolean;
  onClose: () => void;
  lesson: LessonLite | null;
  outcome?: Outcome;
}) {
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => !next && onClose()}
      title={lesson?.status === "scheduled" || !lesson ? "Log lesson" : "Lesson record"}
      description={lesson ? `${lesson.studentName} · ${lesson.dateLabel}, ${lesson.time} to ${lesson.endTime}` : undefined}
    >
      {lesson ? (
        <LogForm key={`${lesson.id}:${outcome ?? ""}`} lesson={lesson} initial={outcome} onClose={onClose} />
      ) : null}
    </Dialog>
  );
}

function LogForm({
  lesson,
  initial,
  onClose,
}: {
  lesson: LessonLite;
  initial?: Outcome;
  onClose: () => void;
}) {
  const ws = useWorkspace();
  const [outcome, setOutcome] = useState<Outcome>(
    initial ?? (lesson.status === "scheduled" ? "completed" : lesson.status),
  );
  // A lesson that happened is charged; a missed one usually is; a cancelled one usually is not.
  // A student on a monthly fee is covered by it, so their lessons start unticked.
  const monthly = ws.studentById(lesson.studentId)?.billing === "month";
  const [charged, setCharged] = useState(
    lesson.status === "scheduled" ? !monthly && initial !== "cancelled" : lesson.charged,
  );
  const [chargeTouched, setChargeTouched] = useState(lesson.status !== "scheduled");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function chooseOutcome(next: Outcome) {
    setOutcome(next);
    if (!chargeTouched) setCharged(!monthly && next !== "cancelled");
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    form.set("status", outcome);
    form.set("charged", charged ? "yes" : "no");
    const summary = String(form.get("summary") ?? "");
    const homework = String(form.get("homework") ?? "");
    setError(null);
    startTransition(async () => {
      const result = await logLesson(lesson.id, form);
      if (!result.ok) return setError(result.error);
      // The stamp lands when the lesson gets a new one, not when only its notes were edited.
      if (outcome !== lesson.status) ws.markLanded("lesson", lesson.id);
      onClose();

      const student = ws.studentById(lesson.studentId);
      const canShare = outcome === "completed" && student && (summary.trim() || homework.trim());
      toast.success(outcome === "completed" ? "Lesson logged" : "Lesson updated", {
        description: canShare ? "The parent page is up to date." : undefined,
        action: canShare
          ? {
              label: "Send to parent",
              onClick: () =>
                ws.share({
                  title: "Send the lesson summary",
                  subject: `${student.name}'s lesson on ${lesson.dateLabel}`,
                  studentId: student.id,
                  text: lessonMessage({
                    parentName: student.parentName,
                    studentName: student.name,
                    tutorName: ws.tutorName,
                    dateLabel: lesson.dateLabel,
                    summary,
                    homework,
                    url: student.parentUrl ?? student.studentUrl,
                  }),
                }),
            }
          : undefined,
      });
    });
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <FormError message={error} />

      <Segmented
        name="outcome"
        label="What happened"
        value={outcome}
        onChange={chooseOutcome}
        options={[
          { value: "completed", label: "It happened" },
          { value: "missed", label: "Student missed it" },
          { value: "cancelled", label: "Cancelled" },
        ]}
      />

      {outcome === "completed" ? (
        <>
          <Field
            label="What you covered"
            htmlFor="log-summary"
            hint="The parent sees this on their page."
          >
            <Textarea
              id="log-summary"
              name="summary"
              rows={3}
              maxLength={4000}
              defaultValue={lesson.summary ?? lesson.topic ?? ""}
              autoFocus
            />
          </Field>
          <Field label="Homework" htmlFor="log-homework" optional hint="Shown to the student and the parent.">
            <Textarea
              id="log-homework"
              name="homework"
              rows={2}
              maxLength={4000}
              defaultValue={lesson.homework ?? ""}
            />
          </Field>
        </>
      ) : (
        <Field
          label="Note for the parent"
          htmlFor="log-summary"
          optional
          hint="Shown on their page next to this lesson."
        >
          <Textarea
            id="log-summary"
            name="summary"
            rows={2}
            maxLength={4000}
            defaultValue={lesson.status === "scheduled" ? "" : (lesson.summary ?? "")}
          />
        </Field>
      )}

      <Field label="Private notes" htmlFor="log-private" optional hint="Only you can see these.">
        <Textarea
          id="log-private"
          name="privateNotes"
          rows={2}
          maxLength={4000}
          defaultValue={lesson.privateNotes ?? ""}
        />
      </Field>

      <div className="rounded-control border border-line bg-ground p-3">
        <label className="flex cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            checked={charged}
            onChange={(event) => {
              setCharged(event.target.checked);
              setChargeTouched(true);
            }}
            className="mt-0.5 size-5 shrink-0 cursor-pointer accent-primary"
          />
          <span>
            <span className="font-semibold">Charge for this lesson</span>
            <span className="block text-meta text-ink-2">
              {charged
                ? monthly
                  ? "Charged on top of the monthly fee, for an extra lesson."
                  : "It is added to what the parent owes."
                : monthly
                  ? "Covered by the monthly fee."
                  : "Nothing is added to the balance."}
            </span>
          </span>
        </label>
        {charged ? (
          <Field label={`Price (${ws.currency})`} htmlFor="log-price" className="mt-3 max-w-40">
            <Input
              id="log-price"
              name="price"
              inputMode="decimal"
              autoComplete="off"
              defaultValue={moneyInput(lesson.priceCents)}
            />
          </Field>
        ) : null}
      </div>

      <DialogActions>
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" loading={pending}>
          {lesson.status === "scheduled" ? "Save to record" : "Save changes"}
        </Button>
      </DialogActions>
    </form>
  );
}
