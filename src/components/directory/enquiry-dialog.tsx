"use client";

import { useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import Link from "@/components/link";
import { Button } from "@/components/ui/button";
import { Dialog, DialogActions, FormError } from "@/components/ui/dialog";
import { Field, Input, Segmented, Select, Textarea } from "@/components/ui/field";
import { Stamped } from "@/components/ui/stamps";
import { sendEnquiry } from "@/lib/data/find";
import { checkEnquiry, ENQUIRY_MAX_MESSAGE } from "@/lib/directory";
import { firstName } from "@/lib/share";

/**
 * The request a visitor sends to a tutor. It lands in the tutor's Requests and nowhere else;
 * nothing is emailed by the site. The form is checked here for a quick answer and again by the
 * Worker, which also limits how many one sender can send.
 */
export function EnquiryDialog({
  open,
  onOpenChange,
  slug,
  tutorName,
  courses,
  courseId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  slug: string;
  tutorName: string;
  courses: { id: string; title: string }[];
  /** The course the visitor asked about, already chosen in the form. */
  courseId: string | null;
}) {
  const first = firstName(tutorName) || tutorName;
  return (
    <Dialog open={open} onOpenChange={onOpenChange} title={`Write to ${first}`} wide>
      {/* The form mounts with the dialog, so it starts empty each time and its clock starts now. */}
      <EnquiryForm slug={slug} tutorFirst={first} courses={courses} courseId={courseId} onClose={() => onOpenChange(false)} />
    </Dialog>
  );
}

function EnquiryForm({
  slug,
  tutorFirst,
  courses,
  courseId,
  onClose,
}: {
  slug: string;
  tutorFirst: string;
  courses: { id: string; title: string }[];
  courseId: string | null;
  onClose: () => void;
}) {
  const [forWhom, setForWhom] = useState<"me" | "child">("me");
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
      name: String(form.get("name") ?? ""),
      email: String(form.get("email") ?? ""),
      phone: String(form.get("phone") ?? ""),
      forWhom,
      studentName: String(form.get("studentName") ?? ""),
      message: String(form.get("message") ?? ""),
      courseId: String(form.get("courseId") ?? ""),
      website: String(form.get("enquiry_topic_confirm") ?? ""),
      took: opened.current === null ? 0 : Date.now() - opened.current,
    };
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
        <p className="mt-1 max-w-[52ch] text-ink-2">
          {tutorFirst} will reply to the email address or phone number you gave. Nothing else
          happens until then, and you have not signed up for anything.
        </p>
        <DialogActions>
          <Button onClick={onClose}>Done</Button>
        </DialogActions>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <FormError message={error} />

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
        <Textarea id="enq-message" name="message" required rows={5} maxLength={ENQUIRY_MAX_MESSAGE} />
      </Field>

      {/* Not for people: left empty by anyone who can see the page. */}
      <div aria-hidden="true" className="absolute -left-[9999px] size-px overflow-hidden">
        <label>
          Leave this empty
          <input name="enquiry_topic_confirm" type="text" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <p className="text-meta text-ink-2">
        Your message and contact details go to {tutorFirst} only. If you are under 16, ask a parent
        to send this.{" "}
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
