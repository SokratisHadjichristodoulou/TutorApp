"use client";

import { BellRing, Check, Copy, Plus, Send, Wallet } from "lucide-react";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { formatMoney } from "@/lib/money";
import { firstName, firstNames, inviteMessage, reminderMessage, studentInviteMessage } from "@/lib/share";
import { useWorkspace, type NewLessonPrefill, type PaymentPrefill } from "./workspace";

type Look = { variant?: "primary" | "secondary" | "ghost"; size?: "md" | "sm" | "lg"; className?: string };

export function NewLessonButton({
  prefill,
  children = "New lesson",
  ...look
}: Look & { prefill?: NewLessonPrefill; children?: ReactNode }) {
  const ws = useWorkspace();
  return (
    <Button {...look} icon={<Plus className="size-4" aria-hidden="true" />} onClick={() => ws.newLesson(prefill)}>
      {children}
    </Button>
  );
}

export function RecordPaymentButton({
  prefill,
  children = "Record payment",
  ...look
}: Look & { prefill?: PaymentPrefill; children?: ReactNode }) {
  const ws = useWorkspace();
  return (
    <Button
      variant="secondary"
      {...look}
      icon={<Wallet className="size-4" aria-hidden="true" />}
      onClick={() => ws.recordPayment(prefill)}
    >
      {children}
    </Button>
  );
}

/**
 * Opens a ready-written payment reminder for the tutor to send. One parent gets one reminder:
 * pass every child of theirs who owes, with the amounts added up.
 */
export function RemindButton({
  studentIds,
  balanceCents,
  unpaidLessons,
  unpaidMonths = 0,
  children = "Remind",
  ...look
}: Look & {
  studentIds: string[];
  balanceCents: number;
  unpaidLessons: number;
  unpaidMonths?: number;
  children?: ReactNode;
}) {
  const ws = useWorkspace();
  const students = studentIds.map((id) => ws.studentById(id)).filter((s) => s !== undefined);
  const student = students[0];
  if (!student) return null;
  const names = students.map((s) => s.name);
  return (
    <Button
      variant="secondary"
      size="sm"
      {...look}
      icon={<BellRing className="size-4" aria-hidden="true" />}
      onClick={() =>
        ws.share({
          title: `Remind ${firstName(student.parentName) || "the parent"}`,
          subject: `Lessons with ${firstNames(names)}: ${formatMoney(balanceCents, ws.currency)} outstanding`,
          studentId: student.id,
          text: reminderMessage({
            parentName: student.parentName,
            studentNames: names,
            tutorName: ws.tutorName,
            amount: formatMoney(balanceCents, ws.currency),
            unpaidLessons,
            unpaidMonths,
            paymentNote: ws.paymentNote,
            url: student.parentUrl ?? student.studentUrl,
          }),
        })
      }
    >
      {children}
    </Button>
  );
}

/** Opens the invitation to the parent page (payments, for all their children), ready to send. */
export function InviteParentButton({
  studentId,
  children = "Send",
  ...look
}: Look & { studentId: string; children?: ReactNode }) {
  const ws = useWorkspace();
  const student = ws.studentById(studentId);
  if (!student?.parentUrl) return null;
  const names = [student.name, ...student.siblingNames];
  const url = student.parentUrl;
  return (
    <Button
      {...look}
      icon={<Send className="size-4" aria-hidden="true" />}
      onClick={() =>
        ws.share({
          title: `Send ${firstName(student.parentName) || "the parent"} their page`,
          subject: `${firstNames(names)}'s lessons and payments`,
          studentId,
          text: inviteMessage({
            parentName: student.parentName,
            studentNames: names,
            tutorName: ws.tutorName,
            url,
          }),
        })
      }
    >
      {children}
    </Button>
  );
}

/** Opens the invitation to the student's own page (materials and homework), ready to send. */
export function InviteStudentButton({
  studentId,
  children = "Send",
  ...look
}: Look & { studentId: string; children?: ReactNode }) {
  const ws = useWorkspace();
  const student = ws.studentById(studentId);
  if (!student) return null;
  return (
    <Button
      {...look}
      icon={<Send className="size-4" aria-hidden="true" />}
      onClick={() =>
        ws.share({
          title: `Send ${firstName(student.name)} their page`,
          subject: `Your page for lessons with ${ws.tutorName}`,
          studentId,
          to: "student",
          text: studentInviteMessage({
            studentName: student.name,
            tutorName: ws.tutorName,
            url: student.studentUrl,
          }),
        })
      }
    >
      {children}
    </Button>
  );
}

export function CopyButton({
  text,
  children = "Copy",
  done = "Copied",
  ...look
}: Look & { text: string; children?: ReactNode; done?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <Button
      variant="secondary"
      {...look}
      icon={copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          setTimeout(() => setCopied(false), 1800);
        } catch {
          toast.error("Copying isn't allowed here. Select the text and copy it by hand.");
        }
      }}
    >
      {copied ? done : children}
    </Button>
  );
}
