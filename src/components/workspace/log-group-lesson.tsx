"use client";

import clsx from "clsx";
import { useState, useTransition, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogActions, FormError } from "@/components/ui/dialog";
import { Field, Input, Segmented, Textarea } from "@/components/ui/field";
import { StudentDot } from "@/components/ui/student";
import { logGroupLesson } from "@/lib/actions/groups";
import { moneyInput } from "@/lib/money";
import { groupSummaryMessage } from "@/lib/share";
import type { LessonLite } from "./types";
import { useWorkspace } from "./workspace";

type Outcome = "completed" | "cancelled";
type Attendance = Record<string, { came: boolean; charged: boolean }>;

/** Logs a group lesson once for the whole group, with who came and who is charged. */
export function LogGroupLessonDialog({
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
      title={lesson?.status === "scheduled" || !lesson ? "Log group lesson" : "Group lesson record"}
      description={lesson ? `${lesson.studentName} · ${lesson.dateLabel}, ${lesson.time} to ${lesson.endTime}` : undefined}
    >
      {lesson?.members ? (
        <GroupLogForm key={`${lesson.id}:${outcome ?? ""}`} lesson={lesson} initial={outcome} onClose={onClose} />
      ) : null}
    </Dialog>
  );
}

function GroupLogForm({
  lesson,
  initial,
  onClose,
}: {
  lesson: LessonLite;
  initial?: Outcome;
  onClose: () => void;
}) {
  const ws = useWorkspace();
  const members = lesson.members ?? [];
  const unlogged = lesson.status === "scheduled";
  const [outcome, setOutcome] = useState<Outcome>(
    initial ?? (lesson.status === "cancelled" ? "cancelled" : "completed"),
  );
  // Everyone came and pays, unless a student's own row says otherwise. A student on a monthly
  // fee is covered by it, so they start unticked.
  const [attendance, setAttendance] = useState<Attendance>(() =>
    Object.fromEntries(
      members.map((m) => [
        m.lessonId,
        m.status === "scheduled"
          ? { came: true, charged: ws.studentById(m.studentId)?.billing !== "month" }
          : { came: m.status !== "missed" && m.status !== "cancelled", charged: m.charged },
      ]),
    ),
  );
  const [chargeCancelled, setChargeCancelled] = useState(lesson.status === "cancelled" && lesson.charged);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const set = (id: string, change: Partial<Attendance[string]>) =>
    setAttendance((all) => ({ ...all, [id]: { ...all[id], ...change } }));
  const cameCount = members.filter((m) => attendance[m.lessonId]?.came).length;

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    form.set("status", outcome);
    for (const m of members) {
      const a = attendance[m.lessonId];
      form.set(`came:${m.lessonId}`, a.came ? "yes" : "no");
      form.set(`charged:${m.lessonId}`, (outcome === "cancelled" ? chargeCancelled : a.charged) ? "yes" : "no");
    }
    const summary = String(form.get("summary") ?? "");
    const homework = String(form.get("homework") ?? "");
    setError(null);
    startTransition(async () => {
      const result = await logGroupLesson(lesson.group!.sessionId, form);
      if (!result.ok) return setError(result.error);
      if (outcome !== lesson.status) ws.markLanded("lesson", lesson.id);
      onClose();
      const canShare = outcome === "completed" && (summary.trim() || homework.trim());
      toast.success(outcome === "completed" ? "Group lesson logged" : "Group lesson updated", {
        description: canShare ? "Every student's and parent's page is up to date." : undefined,
        action: canShare
          ? {
              label: "Message the group",
              onClick: () =>
                ws.share({
                  title: "Send the lesson summary",
                  subject: `${lesson.studentName} on ${lesson.dateLabel}`,
                  to: "group",
                  text: groupSummaryMessage({
                    groupName: lesson.studentName,
                    tutorName: ws.tutorName,
                    dateLabel: lesson.dateLabel,
                    summary,
                    homework,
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
        onChange={setOutcome}
        options={[
          { value: "completed", label: "It happened" },
          { value: "cancelled", label: "Cancelled" },
        ]}
      />

      {outcome === "completed" ? (
        <>
          <fieldset className="rounded-control border border-line">
            <legend className="sr-only">Who came</legend>
            <p className="flex items-center justify-between border-b border-line px-3 py-2 text-meta font-semibold text-ink-2">
              <span>Who came</span>
              <span className="tabular-nums">
                {cameCount} of {members.length}
              </span>
            </p>
            <ul>
              {members.map((m) => {
                const a = attendance[m.lessonId];
                return (
                  <li
                    key={m.lessonId}
                    className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-line px-3 py-2.5 last:border-b-0"
                  >
                    <span className="flex min-w-0 flex-1 basis-32 items-center gap-2">
                      <StudentDot hue={m.hue} />
                      <span dir="auto" className={clsx("truncate font-semibold", !a.came && "text-ink-2")}>
                        {m.name}
                      </span>
                    </span>
                    <Segmented
                      name={`came-choice:${m.lessonId}`}
                      label={`Did ${m.name} come?`}
                      value={a.came ? "yes" : "no"}
                      onChange={(value) => set(m.lessonId, { came: value === "yes" })}
                      options={[
                        { value: "yes", label: "Came" },
                        { value: "no", label: "Missed" },
                      ]}
                    />
                    <label className="flex cursor-pointer items-center gap-2 text-ink-2">
                      <input
                        type="checkbox"
                        checked={a.charged}
                        onChange={(event) => set(m.lessonId, { charged: event.target.checked })}
                        aria-label={`Charge ${m.name}`}
                        className="size-5 cursor-pointer accent-primary"
                      />
                      Charge
                    </label>
                  </li>
                );
              })}
            </ul>
          </fieldset>

          <Field
            label="What you covered"
            htmlFor="group-log-summary"
            hint="Every student's parent sees this on their page."
          >
            <Textarea
              id="group-log-summary"
              name="summary"
              rows={3}
              maxLength={4000}
              defaultValue={lesson.summary ?? lesson.topic ?? ""}
            />
          </Field>
          <Field label="Homework" htmlFor="group-log-homework" optional hint="Shown to every student in the group.">
            <Textarea
              id="group-log-homework"
              name="homework"
              rows={2}
              maxLength={4000}
              defaultValue={lesson.homework ?? ""}
            />
          </Field>
        </>
      ) : (
        <>
          <Field label="Note for the parents" htmlFor="group-log-summary" optional hint="Shown on each parent's page.">
            <Textarea
              id="group-log-summary"
              name="summary"
              rows={2}
              maxLength={4000}
              defaultValue={unlogged ? "" : (lesson.summary ?? "")}
            />
          </Field>
          <label className="flex cursor-pointer items-start gap-3 rounded-control border border-line bg-ground p-3">
            <input
              type="checkbox"
              checked={chargeCancelled}
              onChange={(event) => setChargeCancelled(event.target.checked)}
              className="mt-0.5 size-5 shrink-0 cursor-pointer accent-primary"
            />
            <span>
              <span className="font-semibold">Charge for this lesson</span>
              <span className="block text-meta text-ink-2">
                {chargeCancelled ? "Each student is charged the price below." : "Nothing is added to anyone's balance."}
              </span>
            </span>
          </label>
        </>
      )}

      <div className="grid grid-cols-2 gap-3">
        <Field label={`Price per student (${ws.currency})`} htmlFor="group-log-price">
          <Input
            id="group-log-price"
            name="price"
            inputMode="decimal"
            autoComplete="off"
            defaultValue={moneyInput(lesson.priceCents)}
          />
        </Field>
      </div>

      <Field label="Private notes" htmlFor="group-log-private" optional hint="Only you can see these.">
        <Textarea
          id="group-log-private"
          name="privateNotes"
          rows={2}
          maxLength={4000}
          defaultValue={lesson.privateNotes ?? ""}
        />
      </Field>

      <DialogActions>
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" loading={pending}>
          {unlogged ? "Save to record" : "Save changes"}
        </Button>
      </DialogActions>
    </form>
  );
}
