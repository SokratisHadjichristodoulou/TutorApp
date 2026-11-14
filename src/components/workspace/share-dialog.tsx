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
  studentId: string;
  text: string;
};

/**
 * The app writes the message and the tutor sends it from their own WhatsApp or email, so the
 * family hears from the person they know.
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
  const student = ws.studentById(request.studentId);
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

  const missing = !student?.parentPhone && !student?.parentEmail;

  return (
    <div className="flex flex-col gap-4">
      <Field
        label="Message"
        htmlFor="share-text"
        hint={
          missing
            ? "No phone or email is saved for this family yet, so you'll pick the contact yourself."
            : undefined
        }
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
            href={mailtoUrl(student?.parentEmail, request.subject, text)}
            onClick={onClose}
            className={buttonClass({ variant: "secondary" })}
          >
            <Mail className="size-4" aria-hidden="true" />
            Email
          </a>
          <a
            href={whatsappUrl(student?.parentPhone, text)}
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
