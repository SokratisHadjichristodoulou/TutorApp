"use client";

import { ChevronRight, Mail, MessageCircle, Trash2, Undo2, UserPlus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { StudentDialog, type StudentStart, type TutorDefaults } from "@/components/students/student-form";
import { Button, buttonClass } from "@/components/ui/button";
import { Dialog, DialogActions } from "@/components/ui/dialog";
import { DateStamp, Stamped, type LessonTone } from "@/components/ui/stamps";
import { acceptEnquiry, answerEnquiry, deleteEnquiry } from "@/lib/actions/directory";
import type { Enquiry } from "@/lib/db/schema";
import { studentHref } from "@/lib/links";
import { enquiryDeclineMessage, enquiryReplyMessage, firstName, mailtoUrl, whatsappUrl } from "@/lib/share";
import type { Stamp } from "@/lib/time";

/** A request as its row needs it: the dates are already written out in the tutor's time zone. */
export type RequestItem = Enquiry & {
  parts: Stamp;
  /** "Tuesday 24 November, 18:40" */
  sentLabel: string;
  /** How long the lessons of the course asked about are, when the course is still listed. */
  courseMinutes: number | null;
};

const tone: Record<Enquiry["status"], LessonTone> = { new: "upcoming", accepted: "done", declined: "void", spam: "void" };

function StatusStamp({ status, land }: { status: Enquiry["status"]; land?: boolean }) {
  if (status === "new") return <Stamped tone="upcoming">New</Stamped>;
  if (status === "accepted")
    return (
      <Stamped tone="done" land={land ? "after-dialog" : undefined}>
        Student
      </Stamped>
    );
  return <Stamped tone="quiet">{status === "spam" ? "Spam" : "Declined"}</Stamped>;
}

/** "For Nikos, their child" / "For themselves". */
function forWords(request: Enquiry): string {
  if (request.forWhom === "me") return "For themselves";
  return request.studentName ? `For ${request.studentName}, their child` : "For their child";
}

/** What adding this request as a student also does, when it came from a TutorApp account. */
function accountWords(request: Enquiry): string | null {
  if (request.accountKind === "parent")
    return "Sent from a parent's account. Add them as a student, and the parent's page goes on that account's home straight away.";
  if (request.accountKind === "student")
    return "Sent from a student's account. Add them as a student, and their page goes on that account's home straight away.";
  return null;
}

/** What the "Add a student" form starts with: the request, turned into a student and a parent. */
function studentStart(request: RequestItem): StudentStart {
  return {
    name: request.forWhom === "child" ? (request.studentName ?? "") : request.fromName,
    subject: request.courseTitle?.slice(0, 80) ?? null,
    parentName: request.fromName,
    parentEmail: request.email,
    parentPhone: request.phone,
    lessonMinutes: request.courseMinutes,
    notes: `Request, ${request.sentLabel}:\n${request.message}`.slice(0, 4000),
  };
}

function RequestRow({ request, landed, onOpen }: { request: RequestItem; landed: boolean; onOpen: () => void }) {
  const struck = request.status === "declined" || request.status === "spam";
  return (
    <li className="sep [--sep-inset:4.75rem] sm:[--sep-inset-sm:5.25rem]">
      <button
        type="button"
        onClick={onOpen}
        className="flex w-full cursor-pointer items-center gap-3 px-4 py-3 text-left transition-[background-color] duration-150 ease-out hover:bg-sunken active:bg-sunken sm:gap-4 sm:px-5"
      >
        <DateStamp parts={request.parts} tone={tone[request.status]} />
        <span className="min-w-0 flex-1">
          <span dir="auto" className={struck ? "block truncate text-left font-semibold text-ink-3 line-through" : "block truncate text-left font-semibold"}>
            {request.fromName}
          </span>
          <span dir="auto" className="block truncate text-left text-ink-2">
            {[request.courseTitle, forWords(request)].filter(Boolean).join(" · ")}
          </span>
          <span dir="auto" className="block truncate text-left text-ink-2">
            {request.message}
          </span>
        </span>
        <StatusStamp status={request.status} land={landed} />
        <ChevronRight className="size-5 shrink-0 text-ink-3" aria-hidden="true" />
      </button>
    </li>
  );
}

/**
 * The inbox: the requests still waiting, then the answered ones. One request is open at a time,
 * and it stays open while its answer moves it from one list to the other.
 */
export function RequestsBoard({
  requests,
  tutorName,
  defaults,
}: {
  requests: RequestItem[];
  tutorName: string;
  defaults: TutorDefaults;
}) {
  const router = useRouter();
  const [openId, setOpenId] = useState<string | null>(null);
  const [addingId, setAddingId] = useState<string | null>(null);
  // The request that has just become a student: its stamp lands once.
  const [landedId, setLandedId] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const fresh = requests.filter((request) => request.status === "new");
  const answered = requests.filter((request) => request.status !== "new");
  const request = requests.find((one) => one.id === openId) ?? null;
  const adding = requests.find((one) => one.id === addingId) ?? null;

  const answer = (id: string, status: "declined" | "spam" | "new", said: string) =>
    startTransition(async () => {
      const result = await answerEnquiry(id, status);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      // After a decline the request stays open, with a kind reply ready to send.
      if (status !== "declined") setOpenId(null);
      toast.success(said);
    });

  const remove = (id: string) =>
    startTransition(async () => {
      const result = await deleteEnquiry(id);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      setOpenId(null);
      toast.success("Request deleted");
    });

  const saved = (id: string, studentId: string, fromAccount: boolean) => {
    setLandedId(id);
    startTransition(async () => {
      const result = await acceptEnquiry(id, studentId);
      if (!result.ok) toast.error(result.error);
      toast.success("Student added", {
        description: fromAccount ? "Their page is on their TutorApp home now." : undefined,
        action: { label: "Open", onClick: () => router.push(studentHref(studentId)) },
      });
    });
  };

  const reply = request
    ? request.status === "declined"
      ? enquiryDeclineMessage({ fromName: request.fromName, tutorName })
      : enquiryReplyMessage({ fromName: request.fromName, courseTitle: request.courseTitle, tutorName })
    : "";
  const first = request ? firstName(request.fromName) || request.fromName : "";
  const rows = (list: RequestItem[]) =>
    list.map((one) => (
      <RequestRow key={one.id} request={one} landed={one.id === landedId} onOpen={() => setOpenId(one.id)} />
    ));

  return (
    <div className="flex max-w-3xl flex-col gap-8">
      {fresh.length > 0 ? (
        <ul aria-label="New requests" className="card overflow-clip py-1">
          {rows(fresh)}
        </ul>
      ) : null}
      {answered.length > 0 ? (
        <section aria-labelledby="answered-heading">
          <h2 id="answered-heading" className="mb-2.5 text-lead font-[650]">
            Answered
          </h2>
          <ul className="card overflow-clip py-1">{rows(answered)}</ul>
          <p className="mt-2 text-meta text-ink-3">
            Declined requests are deleted after 90 days and spam after 180. You can delete any of them sooner.
          </p>
        </section>
      ) : null}

      <Dialog
        open={request !== null}
        onOpenChange={(open) => {
          if (!open) setOpenId(null);
        }}
        title={request ? `Request from ${request.fromName}` : "Request"}
        description={request?.sentLabel}
        wide
      >
        {request ? (
          <>
            <dl className="rounded-[12px] bg-ground">
              {(
                [
                  ["Course", request.courseTitle ?? "Not chosen"],
                  ["Lessons", forWords(request)],
                ] as const
              ).map(([label, value]) => (
                <div key={label} className="sep flex gap-4 px-3 py-2.5 [--sep-inset:0.75rem]">
                  <dt className="w-20 shrink-0 font-semibold text-ink-2">{label}</dt>
                  <dd dir="auto" className="min-w-0 flex-1 text-left">
                    {value}
                  </dd>
                </div>
              ))}
              <div className="flex gap-4 px-3 py-2.5">
                <dt className="w-20 shrink-0 font-semibold text-ink-2">Reach</dt>
                <dd className="min-w-0 flex-1 break-words tabular-nums">
                  {[request.email, request.phone].filter(Boolean).join(" · ")}
                </dd>
              </div>
            </dl>

            <p dir="auto" className="mt-4 max-w-[68ch] text-left whitespace-pre-line">
              {request.message}
            </p>

            {request.status === "new" && accountWords(request) ? (
              <p className="mt-4 max-w-[68ch] rounded-[12px] bg-upcoming-soft px-3.5 py-2.5 text-upcoming">
                {accountWords(request)}
              </p>
            ) : null}

            {request.status === "spam" ? null : (
              <div className="mt-5">
                <p className="text-meta font-semibold text-ink-2">
                  {request.status === "declined" ? `Let ${first} know` : `Reply to ${first}`}
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {request.phone ? (
                    <a href={whatsappUrl(request.phone, reply)} target="_blank" rel="noreferrer" className={buttonClass({ variant: "secondary" })}>
                      <MessageCircle className="size-4" aria-hidden="true" />
                      WhatsApp
                    </a>
                  ) : null}
                  {request.email ? (
                    <a
                      href={mailtoUrl(request.email, request.courseTitle ? `Your request about ${request.courseTitle}` : "Your request for lessons", reply)}
                      className={buttonClass({ variant: "secondary" })}
                    >
                      <Mail className="size-4" aria-hidden="true" />
                      Email
                    </a>
                  ) : null}
                </div>
                <p className="mt-2 text-meta text-ink-3">
                  The message is started for you. It is sent from your own WhatsApp or email, not by this site.
                </p>
              </div>
            )}

            {request.status === "new" ? (
              <DialogActions className="sm:justify-between">
                <Button
                  variant="ghost"
                  disabled={pending}
                  onClick={() => answer(request.id, "spam", "Marked as spam. This sender can't write to you again.")}
                >
                  Mark as spam
                </Button>
                <div className="flex flex-col-reverse gap-2 sm:flex-row">
                  <Button variant="secondary" disabled={pending} onClick={() => answer(request.id, "declined", "Declined")}>
                    Decline
                  </Button>
                  <Button
                    icon={<UserPlus className="size-4" aria-hidden="true" />}
                    disabled={pending}
                    onClick={() => {
                      setOpenId(null);
                      setAddingId(request.id);
                    }}
                  >
                    Add as student
                  </Button>
                </div>
              </DialogActions>
            ) : (
              <DialogActions className="sm:justify-between">
                <Button
                  variant="ghost"
                  className="text-due"
                  disabled={pending}
                  icon={<Trash2 className="size-4" aria-hidden="true" />}
                  onClick={() => remove(request.id)}
                >
                  Delete request
                </Button>
                <div className="flex flex-col-reverse gap-2 sm:flex-row">
                  {request.status === "accepted" ? (
                    request.studentId ? (
                      <Button variant="secondary" onClick={() => router.push(studentHref(request.studentId!))}>
                        Open the student
                      </Button>
                    ) : null
                  ) : (
                    <Button
                      variant="secondary"
                      disabled={pending}
                      icon={<Undo2 className="size-4" aria-hidden="true" />}
                      onClick={() => answer(request.id, "new", "Back in your new requests")}
                    >
                      Put back as new
                    </Button>
                  )}
                  <Button onClick={() => setOpenId(null)}>Done</Button>
                </div>
              </DialogActions>
            )}
          </>
        ) : null}
      </Dialog>

      <StudentDialog
        open={adding !== null}
        onOpenChange={(open) => {
          if (!open) setAddingId(null);
        }}
        defaults={defaults}
        start={adding ? studentStart(adding) : undefined}
        onSaved={(studentId) => {
          if (adding) saved(adding.id, studentId, adding.accountKind !== null);
        }}
      />
    </div>
  );
}
