"use client";

import { Check, Copy, Mail, MessageCircle } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button, buttonClass } from "@/components/ui/button";
import { Dialog, DialogActions } from "@/components/ui/dialog";
import { Field, Textarea } from "@/components/ui/field";
import { mailtoUrl, whatsappUrl } from "@/lib/share";
import { useWorkspace } from "./workspace";

export type ShareRequest = {
  title: string;
  subject: string;
  /** Whose parent's phone and email to fill in. None for a message to a whole group. */
  studentId?: string;
  text: string;
  /**
   * Who it goes to. The parent's saved phone and email are filled in; nothing is saved for a
   * student, so the tutor picks the contact (often the parent, who passes it on). A group's
   * message goes to the group's own chat or mailing list, which the tutor picks.
   */
  to?: "parent" | "student" | "group";
};

/**
 * The app writes the message and the tutor sends it from their own WhatsApp or email, so the
 * parent or student hears from the person they know.
 */
export function ShareDialog({
  open,
  onClose,
  request,
}: {
  open: boolean;
  onClose: () => void;
  request: ShareRequest | null;
}) {
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => !next && onClose()}
      title={request?.title ?? "Send a message"}
      description="Edit it if you like, then send it from your own WhatsApp or email."
    >
      {request ? <ShareForm key={request.text} request={request} onClose={onClose} /> : null}
    </Dialog>
  );
}

function ShareForm({ request, onClose }: { request: ShareRequest; onClose: () => void }) {
  const ws = useWorkspace();
  const student = request.studentId ? ws.studentById(request.studentId) : undefined;
  const [text, setText] = useState(request.text);
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast.success("Message copied");
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Copying isn't allowed here. Select the text and copy it by hand.");
    }
  }

  const toStudent = request.to === "student";
  const toGroup = request.to === "group";
  const phone = toStudent || toGroup ? null : student?.parentPhone;
  const email = toStudent || toGroup ? null : student?.parentEmail;
  const hint = toGroup
    ? "Send it once, to the group's chat in WhatsApp or to everyone by email."
    : toStudent
    ? "Pick the student in WhatsApp or type their address. For a young student, send it to the parent to pass on."
    : !phone && !email
      ? "No phone or email is saved for this parent yet, so you'll pick the contact yourself."
      : undefined;

  return (
    <div className="flex flex-col gap-4">
      <Field
        label="Message"
        htmlFor="share-text"
        hint={hint}
      >
        <Textarea
          id="share-text"
          rows={9}
          value={text}
          onChange={(event) => setText(event.target.value)}
          className="min-h-48"
        />
      </Field>

      <DialogActions className="sm:justify-between">
        <Button variant="ghost" onClick={copy} icon={copied ? <Check className="size-4" /> : <Copy className="size-4" />}>
          {copied ? "Copied" : "Copy"}
        </Button>
        <div className="flex flex-col-reverse gap-2 sm:flex-row">
          <a
            href={mailtoUrl(email, request.subject, text)}
            onClick={onClose}
            className={buttonClass({ variant: "secondary" })}
          >
            <Mail className="size-4" aria-hidden="true" />
            Email
          </a>
          <a
            href={whatsappUrl(phone, text)}
            target="_blank"
            rel="noreferrer"
            onClick={onClose}
            className={buttonClass({ variant: "primary" })}
          >
            <MessageCircle className="size-4" aria-hidden="true" />
            WhatsApp
          </a>
        </div>
      </DialogActions>
    </div>
  );
}
