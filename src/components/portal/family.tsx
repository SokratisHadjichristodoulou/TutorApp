"use client";

import { Copy, Mail, MessageCircle, UserPlus, Users } from "lucide-react";
import { useState, useTransition, type FormEvent } from "react";
import { toast } from "sonner";
import { Button, buttonClass } from "@/components/ui/button";
import { ConfirmDialog, FormError } from "@/components/ui/dialog";
import { Field, Input } from "@/components/ui/field";
import { Stamped } from "@/components/ui/stamps";
import { acceptFamily, inviteParent, removeFamily } from "@/lib/actions/family";
import type { FamilyChild, FamilyInvite, FamilyParent } from "@/lib/data/portal";
import { firstName, mailtoUrl, whatsappUrl } from "@/lib/share";
import { appOrigin } from "@/lib/urls";

/** The message a student sends their parent, from their own email or WhatsApp. */
export function parentInviteMessage(input: { studentName: string; email: string; url: string }): string {
  return [
    "Hi,",
    "",
    "I'd like you to see my lessons on TutorApp: when they are, who with, and what they cost. Open this link and accept, signed in to a parent account with this email address:",
    input.email,
    "",
    input.url,
    "",
    firstName(input.studentName) || input.studentName,
  ].join("\n");
}

/**
 * A student's parents, on their home: who can see their lessons, and inviting one more. The
 * invite goes from the student's own email or WhatsApp; only a parent's account with that address
 * can accept it, so nobody else sees their lessons, even by mistake.
 */
export function StudentParents({ parents, studentName }: { parents: FamilyParent[]; studentName: string }) {
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState<{ email: string; url: string } | null>(null);
  const [removing, setRemoving] = useState<FamilyParent | null>(null);
  const [pending, startTransition] = useTransition();

  const invite = (email: string) =>
    startTransition(async () => {
      setError(null);
      const result = await inviteParent(email);
      if (!result.ok) return setError(result.error);
      setSent({ email: email.trim().toLowerCase(), url: `${appOrigin()}/family/${result.data.token}` });
    });

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    invite(String(new FormData(event.currentTarget).get("email") ?? ""));
  }

  const message = sent ? parentInviteMessage({ studentName, email: sent.email, url: sent.url }) : "";

  return (
    <section aria-labelledby="parents-heading" className="card">
      <div className="px-4 pt-4 sm:px-5">
        <h2 id="parents-heading" className="text-lead font-bold">
          Your parents
        </h2>
        <p className="mt-1 max-w-[62ch] text-ink-2">
          Invite a parent to see your lessons from every tutor: when, who with, and what they cost. They can&apos;t
          change anything and never see your materials. You can remove them at any time.
        </p>
      </div>

      {parents.length > 0 ? (
        <ul className="mt-2">
          {parents.map((parent) => (
            <li key={parent.id} aria-label={parent.name ?? parent.email} className="sep flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3 sm:px-5">
              <div className="min-w-0 flex-1 basis-48">
                <p dir="auto" className="truncate text-left font-semibold">
                  {parent.name ?? parent.email}
                </p>
                {parent.name ? <p className="truncate text-ink-2">{parent.email}</p> : null}
              </div>
              {parent.accepted ? <Stamped tone="done">Linked</Stamped> : <Stamped tone="upcoming">Invited</Stamped>}
              <div className="flex gap-2">
                {parent.accepted ? null : (
                  <Button variant="secondary" size="sm" disabled={pending} onClick={() => invite(parent.email)}>
                    Send again
                  </Button>
                )}
                <Button variant="ghost" size="sm" onClick={() => setRemoving(parent)}>
                  {parent.accepted ? "Remove" : "Cancel"}
                </Button>
              </div>
            </li>
          ))}
        </ul>
      ) : null}

      {sent ? (
        <div className="sep-top px-4 py-4 sm:px-5">
          <p className="font-semibold">Now send it to {sent.email}</p>
          <p className="mt-0.5 text-ink-2">The message is ready. It goes from your own email or WhatsApp, not from this site.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <a
              href={mailtoUrl(sent.email, "See my lessons on TutorApp", message)}
              className={buttonClass({ variant: "primary" })}
            >
              <Mail className="size-4" aria-hidden="true" />
              Email
            </a>
            <a href={whatsappUrl(null, message)} target="_blank" rel="noreferrer" className={buttonClass({ variant: "secondary" })}>
              <MessageCircle className="size-4" aria-hidden="true" />
              WhatsApp
            </a>
            <Button
              variant="ghost"
              icon={<Copy className="size-4" aria-hidden="true" />}
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(sent.url);
                  toast.success("Invite link copied");
                } catch {
                  toast.error("Copying isn't allowed here. Use Email or WhatsApp instead.");
                }
              }}
            >
              Copy link
            </Button>
          </div>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="sep-top flex flex-col gap-3 px-4 py-4 sm:px-5">
          <FormError message={error} />
          <Field label="Your parent's email" htmlFor="parent-email" hint="Only a parent's account with this address can accept.">
            <Input id="parent-email" name="email" type="email" inputMode="email" autoComplete="off" required maxLength={254} />
          </Field>
          <div>
            <Button type="submit" loading={pending} icon={<UserPlus className="size-4" aria-hidden="true" />}>
              Invite a parent
            </Button>
          </div>
        </form>
      )}

      <ConfirmDialog
        open={removing !== null}
        onOpenChange={(open) => {
          if (!open) setRemoving(null);
        }}
        title={removing?.accepted ? `Remove ${removing.name ?? removing.email}?` : "Cancel this invite?"}
        confirmLabel={removing?.accepted ? "Remove" : "Cancel invite"}
        pending={pending}
        onConfirm={() =>
          startTransition(async () => {
            if (!removing) return;
            const result = await removeFamily(removing.id);
            if (!result.ok) return void toast.error(result.error);
            setRemoving(null);
            toast.success(removing.accepted ? "They no longer see your lessons" : "Invite cancelled");
          })
        }
      >
        <p>
          {removing?.accepted
            ? "They stop seeing your lessons at once. You can invite them again later."
            : "The link you sent stops working."}
        </p>
      </ConfirmDialog>
    </section>
  );
}

/** An invite to this parent's address: accepted deliberately, naming who sent it. */
export function FamilyInvites({ invites }: { invites: FamilyInvite[] }) {
  const [pending, startTransition] = useTransition();
  if (invites.length === 0) return null;
  return (
    <section aria-label="Invites from your children" className="card border-upcoming-line">
      <ul>
        {invites.map((invite) => (
          <li key={invite.token} className="sep flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-4 sm:px-5">
            <p dir="auto" className="min-w-0 flex-1 basis-56 text-left">
              <span className="font-semibold">{invite.studentName || "A student"}</span> invited you to see their lessons
              from every tutor.
            </p>
            <Button
              loading={pending}
              onClick={() =>
                startTransition(async () => {
                  const result = await acceptFamily(invite.token);
                  if (!result.ok) return void toast.error(result.error);
                  toast.success(`You can see ${firstName(invite.studentName) || "their"} lessons now`);
                  window.location.reload();
                })
              }
            >
              Accept
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * A parent's children who linked them, and, until one has, how to get there: the child makes
 * their own student account and invites the parent's address.
 */
export function ParentFamily({ family, email }: { family: FamilyChild[]; email: string }) {
  const [removing, setRemoving] = useState<FamilyChild | null>(null);
  const [pending, startTransition] = useTransition();
  if (family.length === 0) {
    return (
      <section aria-labelledby="family-heading" className="card px-5 py-5">
        <h2 id="family-heading" className="text-lead font-bold">
          See every lesson, from every tutor
        </h2>
        <p className="mt-1 max-w-[62ch] text-ink-2">
          Your child decides who sees their lessons. Three steps, and they show here: when, who with, what they cost and
          whether they are paid.
        </p>
        <ol className="mt-4 flex flex-col gap-3">
          {[
            [
              "Help your child make their student account",
              "They open the invite their tutor sent them and sign up with their own email. On a tutor's parent page, Copy their invite to pass it on.",
            ],
            ["They invite you", `On their home, under Your parents, they type your address: ${email}.`],
            ["You accept", "Open the invite they send you while signed in here, or accept it right on this page."],
          ].map(([title, body], index) => (
            <li key={title} className="flex gap-3">
              <span className="stamp stamp-quiet h-fit">{index + 1}</span>
              <span>
                <span className="block font-semibold">{title}</span>
                <span className="block text-ink-2">{body}</span>
              </span>
            </li>
          ))}
        </ol>
      </section>
    );
  }
  return (
    <section aria-labelledby="family-heading" className="card">
      <h2 id="family-heading" className="px-4 pt-4 pb-1 text-lead font-bold sm:px-5">
        Your children
      </h2>
      <ul>
        {family.map((child) => (
          <li key={child.id} aria-label={child.name} className="sep flex items-center gap-3 px-4 py-3 sm:px-5">
            <Users className="size-5 shrink-0 text-ink-2" aria-hidden="true" />
            <p dir="auto" className="min-w-0 flex-1 text-left">
              <span className="font-semibold">{child.name || "Your child"}</span>
              <span className="text-ink-2"> shares their lessons with you</span>
            </p>
            <Button variant="ghost" size="sm" onClick={() => setRemoving(child)}>
              Remove
            </Button>
          </li>
        ))}
      </ul>
      <ConfirmDialog
        open={removing !== null}
        onOpenChange={(open) => {
          if (!open) setRemoving(null);
        }}
        title={`Stop seeing ${removing?.name || "their"} lessons?`}
        confirmLabel="Remove"
        pending={pending}
        onConfirm={() =>
          startTransition(async () => {
            if (!removing) return;
            const result = await removeFamily(removing.id);
            if (!result.ok) return void toast.error(result.error);
            setRemoving(null);
            toast.success("Removed");
          })
        }
      >
        <p>Their lessons leave your home. They can invite you again.</p>
      </ConfirmDialog>
    </section>
  );
}
