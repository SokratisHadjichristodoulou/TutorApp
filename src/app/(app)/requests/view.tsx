"use client";

import { RequestsBoard, type RequestItem } from "@/components/directory/requests";
import Link from "@/components/link";
import { Loaded } from "@/components/shell/loaded";
import { buttonClass } from "@/components/ui/button";
import { EmptyState, PageHeader, PageSkeleton } from "@/components/ui/layout";
import { listEnquiries, myCourses, myProfile } from "@/lib/data/directory";
import { listParents, listStudents } from "@/lib/data/queries";
import { parentOptions } from "@/lib/data/workspace";
import type { Enquiry } from "@/lib/db/schema";
import { requireReadyTutor } from "@/lib/session";
import { dayKey, fmtDayLong, fmtTime, stampParts } from "@/lib/time";

/**
 * Requests visitors sent from the tutor's public page. "Add as student" turns one into a student
 * and a parent with the usual form, already filled in. A declined request stays in the list,
 * struck through, until it is cleared away.
 */
async function loadRequests() {
  const tutor = await requireReadyTutor();
  const [requests, profile, courses, parents, students] = await Promise.all([
    listEnquiries(tutor.userId),
    myProfile(tutor.userId),
    myCourses(tutor.userId),
    listParents(tutor.userId),
    listStudents(tutor.userId, true),
  ]);
  const tz = tutor.timezone;
  const today = dayKey(new Date(), tz);
  const minutes = new Map(courses.map((course) => [course.id, course.minutes]));
  const item = (request: Enquiry): RequestItem => ({
    ...request,
    parts: stampParts(request.createdAt, tz),
    sentLabel: `${fmtDayLong(dayKey(request.createdAt, tz), today)}, ${fmtTime(request.createdAt, tz)}`,
    courseMinutes: (request.courseId && minutes.get(request.courseId)) || null,
  });
  const defaults = {
    currency: tutor.currency,
    rateCents: tutor.rateCents,
    lessonMinutes: tutor.lessonMinutes,
    parents: parentOptions(parents, students),
  };
  const fresh = requests.filter((request) => request.status === "new");
  const listed = Boolean(profile?.published && profile.approved);

  return (
    <>
      <PageHeader
        title="Requests"
        subtitle={
          fresh.length === 0
            ? "Nobody is waiting for an answer."
            : `${fresh.length} ${fresh.length === 1 ? "person is" : "people are"} waiting for an answer.`
        }
        actions={
          <Link href="/profile" className={buttonClass({ variant: "secondary" })}>
            Public profile
          </Link>
        }
      />

      {requests.length === 0 ? (
        <div className="rounded-panel border border-line bg-surface">
          <EmptyState
            title="No requests yet"
            action={
              listed ? undefined : (
                <Link href="/profile" className={buttonClass()}>
                  Set up your public profile
                </Link>
              )
            }
          >
            {listed
              ? "When someone writes to you from your public page, their message lands here. Share your page's link to be found sooner."
              : "Students write to you from your public page, and their messages land here. Your page is not public yet."}
          </EmptyState>
        </div>
      ) : (
        <RequestsBoard requests={requests.map(item)} tutorName={tutor.name} defaults={defaults} />
      )}
    </>
  );
}

export default function RequestsView() {
  return <Loaded load={loadRequests} fallback={<PageSkeleton rows={4} />} />;
}
