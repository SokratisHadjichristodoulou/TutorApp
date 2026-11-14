"use client";

import { BellRing, Check, Copy, Plus, Send, Wallet } from "lucide-react";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { formatMoney } from "@/lib/money";
import { firstName, inviteMessage, reminderMessage } from "@/lib/share";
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

/** Opens a ready-written payment reminder for the tutor to send. */
export function RemindButton({
  studentId,
  balanceCents,
  unpaidLessons,
  children = "Remind",
  ...look
}: Look & { studentId: string; balanceCents: number; unpaidLessons: number; children?: ReactNode }) {
  const ws = useWorkspace();
  const student = ws.studentById(studentId);
  if (!student) return null;
  return (
    <Button
      variant="secondary"
      size="sm"
      {...look}
      icon={<BellRing className="size-4" aria-hidden="true" />}
      onClick={() =>
        ws.share({
          title: `Remind ${firstName(student.parentName) || "the family"}`,
          subject: `Lessons with ${student.name}: ${formatMoney(balanceCents, ws.currency)} outstanding`,
          studentId,
          text: reminderMessage({
            parentName: student.parentName,
            studentName: student.name,
            tutorName: ws.tutorName,
            amount: formatMoney(balanceCents, ws.currency),
            unpaidLessons,
            paymentNote: ws.paymentNote,
            url: student.portalUrl,
          }),
        })
      }
    >
      {children}
    </Button>
  );
}

/** Opens the invitation to the family page, ready to send. */
export function InviteButton({
  studentId,
  children = "Send the link",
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
          title: "Send the family their page",
          subject: `${student.name}'s lesson page`,
          studentId,
          text: inviteMessage({
            parentName: student.parentName,
            studentName: student.name,
            tutorName: ws.tutorName,
            url: student.portalUrl,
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
