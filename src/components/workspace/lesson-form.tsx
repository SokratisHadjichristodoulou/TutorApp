"use client";

import Link from "@/components/link";
import { useState, useTransition, type FormEvent } from "react";
import { toast } from "sonner";
import { Button, buttonClass } from "@/components/ui/button";
import { Dialog, DialogActions, FormError } from "@/components/ui/dialog";
import { Field, Input, Segmented, Select } from "@/components/ui/field";
import { createGroupLessons } from "@/lib/actions/groups";
import { createLessons, updateLesson } from "@/lib/actions/lessons";
import { lessonPrice, moneyInput } from "@/lib/money";
import { fmtMinutes } from "@/lib/time";
import type { LessonLite } from "./types";
import { useWorkspace, type NewLessonPrefill } from "./workspace";

const LENGTHS = [30, 45, 60, 75, 90, 120];
const REPEATS = [
  [1, "Does not repeat"],
  [4, "Every week, 4 lessons"],
  [8, "Every week, 8 lessons"],
  [12, "Every week, 12 lessons"],
  [24, "Every week, 24 lessons"],
] as const;

type Mode = { lesson: LessonLite } | { prefill: NewLessonPrefill };

export function LessonFormDialog({
  open,
  onClose,
  mode,
  instance,
}: {
  open: boolean;
  onClose: () => void;
  mode: Mode;
  instance: string;
}) {
  const editing = "lesson" in mode ? mode.lesson : null;
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => !next && onClose()}
      title={editing ? (editing.group ? "Change group lesson" : "Change lesson") : "New lesson"}
      description={
        editing
          ? editing.group
            ? `${editing.group.name}. Changes apply to every student in it.`
            : `With ${editing.studentName}`
          : undefined
      }
    >
      {/* Re-mount per lesson so the form always starts from the right values. */}
      <LessonForm key={instance} mode={mode} onClose={onClose} />
    </Dialog>
  );
}

function LessonForm({ mode, onClose }: { mode: Mode; onClose: () => void }) {
  const ws = useWorkspace();
  const editing = "lesson" in mode ? mode.lesson : null;
  const prefill = "prefill" in mode ? mode.prefill : {};

  const firstStudent = prefill.studentId ?? ws.students[0]?.id ?? "";
  const [studentId, setStudentId] = useState(editing?.studentId ?? firstStudent);
  const student = ws.studentById(studentId);
  // A new lesson is for one student or for a whole group.
  const [forWhom, setForWhom] = useState<"student" | "group">(
    prefill.groupId && ws.groupById(prefill.groupId) ? "group" : "student",
  );
  const [groupId, setGroupId] = useState(prefill.groupId ?? ws.groups[0]?.id ?? "");
  const group = ws.groupById(groupId);
  const asGroup = editing ? Boolean(editing.group) : forWhom === "group";

  const [minutes, setMinutes] = useState(
    editing?.minutes ?? (forWhom === "group" ? group?.lessonMinutes : student?.lessonMinutes) ?? 60,
  );
  const [price, setPrice] = useState(
    editing
      ? moneyInput(editing.priceCents)
      : forWhom === "group"
        ? moneyInput(group?.priceCents ?? 0)
        : moneyInput(lessonPrice(student?.rateCents ?? 0, minutes)),
  );
  const [priceTouched, setPriceTouched] = useState(Boolean(editing));
  const [meetingUrl, setMeetingUrl] = useState(
    editing?.meetingUrl ?? (forWhom === "group" ? group?.meetingUrl : student?.meetingUrl) ?? "",
  );
  const [linkTouched, setLinkTouched] = useState(Boolean(editing));
  const [scope, setScope] = useState<"one" | "following">("one");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  // Follow the chosen student's defaults until the tutor types their own value.
  function applyDefaults(nextStudentId: string, nextMinutes: number) {
    const next = ws.studentById(nextStudentId);
    if (!next || editing) return;
    if (!priceTouched) setPrice(moneyInput(lessonPrice(next.rateCents, nextMinutes)));
    if (!linkTouched) setMeetingUrl(next.meetingUrl ?? "");
  }

  // A group has one price per lesson, whatever its length: each student pays it.
  function applyGroupDefaults(nextGroupId: string) {
    const next = ws.groupById(nextGroupId);
    if (!next || editing) return;
    setMinutes(next.lessonMinutes);
    if (!priceTouched) setPrice(moneyInput(next.priceCents));
    if (!linkTouched) setMeetingUrl(next.meetingUrl ?? "");
  }

  function choose(next: "student" | "group") {
    setForWhom(next);
    if (next === "group") applyGroupDefaults(groupId);
    else {
      const nextMinutes = student?.lessonMinutes ?? minutes;
      setMinutes(nextMinutes);
      applyDefaults(studentId, nextMinutes);
    }
  }

  if (!editing && ws.students.length === 0) {
    return (
      <div className="pb-6">
        <p className="text-ink-2">Add a student first, then you can put their lessons in the diary.</p>
        <Link href="/students?new=1" onClick={onClose} className={buttonClass({ className: "mt-4" })}>
          Add a student
        </Link>
      </div>
    );
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setError(null);
    startTransition(async () => {
      if (editing) {
        form.set("scope", scope);
        const result = await updateLesson(editing.id, form);
        if (!result.ok) return setError(result.error);
        toast.success(scope === "following" ? "This and the following lessons changed" : "Lesson changed");
      } else if (forWhom === "group") {
        const result = await createGroupLessons(form);
        if (!result.ok) return setError(result.error);
        const { created, students, overlaps } = result.data;
        const message = `${created === 1 ? "Group lesson added" : `${created} group lessons added`} for ${students} ${students === 1 ? "student" : "students"}`;
        if (overlaps > 0) toast.warning(`${message}. It overlaps another lesson.`);
        else toast.success(message);
      } else {
        const result = await createLessons(form);
        if (!result.ok) return setError(result.error);
        const { created, overlaps } = result.data;
        const message = created === 1 ? "Lesson added" : `${created} lessons added`;
        if (overlaps > 0) toast.warning(`${message}. It overlaps another lesson.`);
        else toast.success(message);
      }
      onClose();
    });
  }

  const lengthOptions = LENGTHS.includes(minutes) ? LENGTHS : [...LENGTHS, minutes].sort((a, b) => a - b);

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <FormError message={error} />

      {editing || ws.groups.length === 0 ? null : (
        <Segmented
          name="forWhom"
          label="Who the lesson is for"
          value={forWhom}
          onChange={choose}
          options={[
            { value: "student", label: "One student" },
            { value: "group", label: "A group" },
          ]}
        />
      )}

      {!editing && forWhom === "group" ? (
        <Field
          label="Group"
          htmlFor="lesson-group"
          hint={
            group
              ? group.memberIds.length === 0
                ? "This group has no students yet."
                : `Adds the lesson for ${group.memberIds.length} ${group.memberIds.length === 1 ? "student" : "students"}: ${group.memberIds
                    .map((id) => ws.studentById(id)?.name)
                    .filter(Boolean)
                    .join(", ")}.`
              : undefined
          }
        >
          <Select
            id="lesson-group"
            name="groupId"
            value={groupId}
            onChange={(event) => {
              setGroupId(event.target.value);
              applyGroupDefaults(event.target.value);
            }}
            required
          >
            {ws.groups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
                {g.subject ? ` · ${g.subject}` : ""}
              </option>
            ))}
          </Select>
        </Field>
      ) : null}

      {editing || forWhom === "group" ? null : (
        <Field label="Student" htmlFor="lesson-student">
          <Select
            id="lesson-student"
            name="studentId"
            value={studentId}
            onChange={(event) => {
              const next = ws.studentById(event.target.value);
              const nextMinutes = next?.lessonMinutes ?? minutes;
              setStudentId(event.target.value);
              setMinutes(nextMinutes);
              applyDefaults(event.target.value, nextMinutes);
            }}
            required
          >
            {ws.students.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
                {s.subject ? ` · ${s.subject}` : ""}
              </option>
            ))}
          </Select>
        </Field>
      )}

      <div className="grid grid-cols-2 gap-3">
        <Field label="Date" htmlFor="lesson-day">
          <Input
            id="lesson-day"
            name="day"
            type="date"
            required
            defaultValue={editing?.day ?? prefill.day ?? ws.today}
          />
        </Field>
        <Field label="Starts at" htmlFor="lesson-time">
          <Input
            id="lesson-time"
            name="time"
            type="time"
            required
            step={300}
            defaultValue={editing?.time ?? prefill.time ?? ws.nextSlot}
          />
        </Field>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Length" htmlFor="lesson-minutes">
          <Select
            id="lesson-minutes"
            name="minutes"
            value={minutes}
            onChange={(event) => {
              const nextMinutes = Number(event.target.value);
              setMinutes(nextMinutes);
              if (!asGroup) applyDefaults(studentId, nextMinutes);
            }}
          >
            {lengthOptions.map((value) => (
              <option key={value} value={value}>
                {fmtMinutes(value)}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={asGroup ? `Price per student (${ws.currency})` : `Price (${ws.currency})`} htmlFor="lesson-price">
          <Input
            id="lesson-price"
            name="price"
            inputMode="decimal"
            autoComplete="off"
            value={price}
            onChange={(event) => {
              setPrice(event.target.value);
              setPriceTouched(true);
            }}
          />
        </Field>
      </div>

      {editing ? null : (
        <Field label="Repeat" htmlFor="lesson-repeat">
          <Select id="lesson-repeat" name="repeatWeeks" defaultValue={1}>
            {REPEATS.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        </Field>
      )}

      <Field label="Topic" htmlFor="lesson-topic" optional>
        <Input
          id="lesson-topic"
          name="topic"
          maxLength={160}
          autoComplete="off"
          defaultValue={editing?.topic ?? ""}
          placeholder="What you plan to cover"
        />
      </Field>

      <Field
        label="Meeting link"
        htmlFor="lesson-link"
        optional
        hint={
          asGroup
            ? "Your Zoom, Meet or Teams link. It becomes the Join button on every student's page in the group."
            : "Your Zoom, Meet or Teams link. It becomes the Join button for you and the student."
        }
      >
        <Input
          id="lesson-link"
          name="meetingUrl"
          type="text" autoCapitalize="none" spellCheck={false}
          inputMode="url"
          autoComplete="off"
          value={meetingUrl}
          onChange={(event) => {
            setMeetingUrl(event.target.value);
            setLinkTouched(true);
          }}
          placeholder="https://"
        />
      </Field>

      {editing?.inSeries ? (
        <Field label="Apply to" htmlFor="lesson-scope">
          <Segmented
            name="scopeChoice"
            label="Apply to"
            value={scope}
            onChange={setScope}
            options={[
              { value: "one", label: "Only this lesson" },
              { value: "following", label: "This and following" },
            ]}
          />
        </Field>
      ) : null}

      <DialogActions>
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" loading={pending}>
          {editing ? "Save changes" : forWhom === "group" ? "Add group lesson" : "Add lesson"}
        </Button>
      </DialogActions>
    </form>
  );
}
