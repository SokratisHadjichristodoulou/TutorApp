"use client";

import { AddCourseButton, CourseList, ProfileForm, PublishStatus } from "@/components/directory/profile-editor";
import { zoneWords } from "@/components/directory/facts";
import Link from "@/components/link";
import { Loaded } from "@/components/shell/loaded";
import { buttonClass } from "@/components/ui/button";
import { PageHeader, PageSkeleton, Panel } from "@/components/ui/layout";
import { myCourses, myProfile, newEnquiries } from "@/lib/data/directory";
import { MAX_COURSES } from "@/lib/directory";
import { requireReadyTutor } from "@/lib/session";
import { appOrigin } from "@/lib/urls";

/**
 * The tutor's public profile and the courses on it. Nothing here is public until the tutor
 * publishes; their students, lessons and money are not part of it and never become public.
 */
async function loadProfile() {
  const tutor = await requireReadyTutor();
  const [profile, courses, waiting] = await Promise.all([
    myProfile(tutor.userId),
    myCourses(tutor.userId),
    newEnquiries(tutor.userId),
  ]);
  const origin = appOrigin();
  const visible = courses.filter((course) => !course.hidden).length;

  return (
    <>
      <PageHeader
        title="Public profile"
        subtitle="How new students find you: your page, and the courses you teach."
        actions={
          <Link href="/requests" className={buttonClass({ variant: "secondary" })}>
            Requests{waiting.length > 0 ? ` (${waiting.length})` : ""}
          </Link>
        }
      />
      <div className="flex max-w-3xl flex-col gap-5">
        <PublishStatus
          profile={profile}
          visibleCourses={visible}
          address={profile ? `${origin}/t/${profile.slug}` : null}
        />

        <Panel title="About you">
          <ProfileForm
            profile={profile}
            accountName={tutor.name}
            origin={origin.replace(/^https?:\/\//, "")}
            zone={zoneWords(tutor.timezone)}
          />
        </Panel>

        <Panel
          title="Courses"
          flush
          action={
            profile && courses.length > 0 && courses.length < MAX_COURSES ? (
              <AddCourseButton currency={tutor.currency} size="sm" />
            ) : null
          }
        >
          <CourseList courses={courses} currency={tutor.currency} ready={profile !== null} />
        </Panel>
      </div>
    </>
  );
}

export default function ProfileView() {
  return <Loaded load={loadProfile} fallback={<PageSkeleton rows={4} />} />;
}
