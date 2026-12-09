"use client";

import { useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import Link from "@/components/link";
import { Button } from "@/components/ui/button";
import { Dialog, DialogActions, FormError } from "@/components/ui/dialog";
import { Field, Input, Segmented, Select, Textarea } from "@/components/ui/field";
import { Stamped } from "@/components/ui/stamps";
import { sendEnquiry } from "@/lib/data/find";
import { checkEnquiry, ENQUIRY_MAX_MESSAGE } from "@/lib/directory";
import type { Member } from "@/lib/session";
import { firstName } from "@/lib/share";

/**
 * The request a visitor sends to a tutor. It lands in the tutor's Requests and nowhere else;
 * nothing is emailed by the site. The form is checked here for a quick answer and again by the
 * Worker, which also limits how many one sender can send.
 *
 * Signed in to a parent's or student's account, there is nothing to fill in: the name and email
 * are the account's (the Worker takes them from the account, not from here), and the message
 * starts written. The request carries the account, and lists on its home page.
 */
export function EnquiryDialog({
  open,
  onOpenChange,
  slug,
  tutorName,
  courses,
  courseId,
  member,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  slug: string;
  tutorName: string;
  courses: { id: string; title: string }[];
  /** The course the visitor asked about, already chosen in the form. */
  courseId: string | null;
  /** The signed-in parent or student, if any. */
  member?: Member | null;
}) {
  const first = firstName(tutorName) || tutorName;
  return (
    <Dialog open={open} onOpenChange={onOpenChange} title={`Write to ${first}`} wide>
      {/* The form mounts with the dialog, so it starts empty each time and its clock starts now.
          It starts again if the account is only known after the dialog opened. */}
      <EnquiryForm
        key={member ? `member-${member.kind}` : "visitor"}
        slug={slug}
        tutorFirst={first}
        courses={courses}
        courseId={courseId}
        member={member ?? null}
        onClose={() => onOpenChange(false)}
      />
    </Dialog>
  );
}

/** The message an account's request starts with, ready to send or to change. */
function openingMessage(tutorFirst: string, course: string | null, kind: Member["kind"]): string {
  const what = course ? ` in ${course}` : "";
  return kind === "parent"
    ? `Hello ${tutorFirst}, I'd like lessons${what} for my child. Which days and times do you have free?`
    : `Hello ${tutorFirst}, I'd like lessons${what}. Which days and times do you have free?`;
}

function EnquiryForm({
  slug,
  tutorFirst,
  courses,
  courseId,
  member,
  onClose,
}: {
  slug: string;
  tutorFirst: string;
  courses: { id: string; title: string }[];
  courseId: string | null;
  member: Member | null;
  onClose: () => void;
}) {
  const [forWhom, setForWhom] = useState<"me" | "child">(member?.kind === "parent" ? "child" : "me");
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [pending, startTransition] = useTransition();
  // When the form opened. A person takes a few seconds to write; a program does not.
  const opened = useRef<number | null>(null);
  useEffect(() => {
    opened.current = Date.now();
  }, []);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const input = {
      // An account's name and email: the Worker uses the account's own, whatever is sent.
      name: member ? member.name : String(form.get("name") ?? ""),
      email: member ? member.email : String(form.get("email") ?? ""),
      phone: String(form.get("phone") ?? ""),
      forWhom: member ? (member.kind === "parent" ? "child" : "me") : forWhom,
      studentName: String(form.get("studentName") ?? ""),
      message: String(form.get("message") ?? ""),
      courseId: String(form.get("courseId") ?? ""),
      website: String(form.get("enquiry_topic_confirm") ?? ""),
      took: opened.current === null ? 0 : Date.now() - opened.current,
    };
    // Sent in one tap from an account is fine: the Worker knows who it is.
    if (member) input.took = Math.max(input.took, 2000);
    const checked = checkEnquiry(input);
    if (!checked.ok) return setError(checked.error);
    setError(null);
    startTransition(async () => {
      const result = await sendEnquiry(slug, input);
      if (!result.ok) return setError(result.error);
      setSent(true);
    });
  }

  if (sent) {
    return (
      <div className="pb-1">
        <Stamped tone="done" land="now">
          Sent
        </Stamped>
        <p className="mt-4 text-lead font-semibold">Your message is with {tutorFirst}.</p>
        {member ? (
          <p className="mt-1 max-w-[52ch] text-ink-2">
            {tutorFirst} will reply to {member.email}. Your request is on your home page, and when{" "}
            {tutorFirst} adds {member.kind === "parent" ? "your child" : "you"} as a student, {tutorFirst}&apos;s page
            appears there too.
          </p>
        ) : (
          <p className="mt-1 max-w-[52ch] text-ink-2">
            {tutorFirst} will reply to the email address or phone number you gave. Nothing else
            happens until then, and you have not signed up for anything.
          </p>
        )}
        <DialogActions>
          {member ? (
            <Link href="/home" className="font-semibold text-primary underline">
              Open your home page
            </Link>
          ) : null}
          <Button onClick={onClose}>Done</Button>
        </DialogActions>
      </div>
    );
  }

  const chosen = courses.find((course) => course.id === courseId)?.title ?? null;

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <FormError message={error} />

      {member ? (
        <div className="rounded-[12px] bg-ground px-3.5 py-3">
          <p className="text-meta font-semibold text-ink-2">From your {member.kind} account</p>
          <p dir="auto" className="text-left">
            <span className="font-semibold">{member.name}</span> · <span className="break-all">{member.email}</span>
          </p>
        </div>
      ) : null}

      {member ? (
        <Field label="Mobile (WhatsApp)" htmlFor="enq-phone" optional hint={`If ${tutorFirst} may write to you there, with the country code.`}>
          <Input id="enq-phone" name="phone" type="tel" inputMode="tel" maxLength={32} autoComplete="tel" placeholder="+357 99 123456" />
        </Field>
      ) : (
        <>
          <Field label="Your name" htmlFor="enq-name">
            <Input id="enq-name" name="name" required maxLength={80} autoComplete="name" autoFocus />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Email" htmlFor="enq-email" hint="Leave an email, a phone number, or both.">
              <Input id="enq-email" name="email" type="email" inputMode="email" maxLength={160} autoComplete="email" />
            </Field>
            <Field label="Mobile (WhatsApp)" htmlFor="enq-phone" hint="With the country code.">
              <Input id="enq-phone" name="phone" type="tel" inputMode="tel" maxLength={32} autoComplete="tel" placeholder="+357 99 123456" />
            </Field>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-meta font-semibold text-ink">Who are the lessons for?</span>
            <Segmented
              name="forWhom"
              label="Who are the lessons for?"
              value={forWhom}
              onChange={setForWhom}
              options={[
                { value: "me", label: "Me" },
                { value: "child", label: "My child" },
              ]}
            />
          </div>
        </>
      )}

      {forWhom === "child" ? (
        <Field label="Your child's first name" htmlFor="enq-student" optional>
          <Input id="enq-student" name="studentName" maxLength={80} autoComplete="off" />
        </Field>
      ) : null}

      {courses.length > 0 ? (
        <Field label="Course" htmlFor="enq-course">
          <Select id="enq-course" name="courseId" defaultValue={courseId ?? ""}>
            <option value="">Not sure yet</option>
            {courses.map((course) => (
              <option key={course.id} value={course.id}>
                {course.title}
              </option>
            ))}
          </Select>
        </Field>
      ) : null}

      <Field
        label="Your message"
        htmlFor="enq-message"
        hint="What you want to learn, the level or exam, and the days that suit you."
      >
        <Textarea
          id="enq-message"
          name="message"
          required
          rows={5}
          maxLength={ENQUIRY_MAX_MESSAGE}
          defaultValue={member ? openingMessage(tutorFirst, chosen, member.kind) : undefined}
        />
      </Field>

      {/* Not for people: left empty by anyone who can see the page. */}
      <div aria-hidden="true" className="absolute -left-[9999px] size-px overflow-hidden">
        <label>
          Leave this empty
          <input name="enquiry_topic_confirm" type="text" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <p className="text-meta text-ink-2">
        Your message and contact details go to {tutorFirst} only.{" "}
        {member ? null : "If you are under 16, ask a parent to send this. "}
        <Link href="/privacy" className="font-semibold text-ink underline">
          How your details are used
        </Link>
      </p>

      <DialogActions>
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" loading={pending}>
          Send to {tutorFirst}
        </Button>
      </DialogActions>
    </form>
  );
}
