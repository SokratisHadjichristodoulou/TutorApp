"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import type { PublicTutor } from "@/lib/data/find";
import { currentMember, type Member } from "@/lib/session";
import { firstName } from "@/lib/share";
import { EnquiryDialog } from "./enquiry-dialog";
import { courseFacts, fromPrice, whereWords, zoneWords } from "./facts";
import { Portrait } from "./portrait";

/** The name, picture and headline at the head of a tutor's page. */
export function TutorHeading({ tutor }: { tutor: PublicTutor }) {
  return (
    <div className="mt-6 flex items-center gap-4 sm:mt-8">
      <Portrait name={tutor.name} photo={tutor.photo} size="lg" tone="rail" />
      <div className="min-w-0">
        <h1 dir="auto" className="text-left text-display font-bold">
          {tutor.name}
        </h1>
        {tutor.headline ? (
          <p dir="auto" className="mt-0.5 text-left text-ink-2">
            {tutor.headline}
          </p>
        ) : null}
      </div>
    </div>
  );
}

/**
 * Everything under the heading of a tutor's page: how to get in touch, the facts, the text about
 * them and their courses. The tutor's own preview draws the same thing with `preview`, where the
 * buttons do nothing.
 */
export function TutorBody({ tutor, preview }: { tutor: PublicTutor; preview?: boolean }) {
  const [asking, setAsking] = useState<{ courseId: string | null } | null>(null);
  // A signed-in parent or student writes from their account, with no details to fill in.
  const [member, setMember] = useState<Member | null>(null);
  useEffect(() => {
    if (preview) return;
    let live = true;
    void currentMember()
      .then((found) => {
        if (live) setMember(found);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [preview]);
  const first = firstName(tutor.name) || tutor.name;
  const price = fromPrice(tutor.courses, tutor.currency);
  const facts: [string, string][] = [
    ["Teaches", whereWords(tutor)],
    ["Languages", tutor.languages.join(", ")],
    ["Lesson times", tutor.timezone ? zoneWords(tutor.timezone) : ""],
    ["Price", price ?? ""],
  ];
  const ask = (courseId: string | null) => {
    if (!preview) setAsking({ courseId });
  };

  return (
    <>
      <section
        aria-label="Get in touch"
        className="flex flex-wrap items-center gap-x-5 gap-y-3 card px-4 py-4 sm:px-5"
      >
        <p className="min-w-0 flex-1 basis-56">
          <span className="block font-semibold">Looking for lessons?</span>
          <span className="block text-ink-2">
            Tell {first} what you want to learn. No account needed.
          </span>
        </p>
        <Button size="lg" className="w-full sm:w-auto" onClick={() => ask(null)} aria-disabled={preview || undefined}>
          Send a request
        </Button>
      </section>

      <section aria-label={`About ${tutor.name}`} className="card">
        <dl>
          {facts
            .filter(([, value]) => value)
            .map(([label, value]) => (
              <div key={label} className="sep flex gap-4 px-4 py-3 sm:px-5">
                <dt className="w-28 shrink-0 font-semibold text-ink-2">{label}</dt>
                <dd dir="auto" className="min-w-0 flex-1 text-left tabular-nums">
                  {value}
                </dd>
              </div>
            ))}
        </dl>
        {tutor.about ? (
          // The rule runs the width of the panel; only the text keeps to a readable measure.
          <div className="sep-top px-4 py-4 sm:px-5">
            <p dir="auto" className="max-w-[68ch] text-left whitespace-pre-line">
              {tutor.about}
            </p>
          </div>
        ) : null}
      </section>

      <section aria-labelledby="courses-heading" className="flex flex-col gap-2.5">
        <h2 id="courses-heading" className="flex min-h-9 items-center text-lead font-[650]">
          Courses
        </h2>
        {tutor.courses.length === 0 ? (
          <p className="card px-4 py-6 text-ink-2 sm:px-5">No courses are listed yet.</p>
        ) : (
          <ul className="card py-1">
            {tutor.courses.map((course) => (
              <li
                key={course.id}
                className="sep flex flex-wrap items-start gap-x-5 gap-y-3 px-4 py-4 sm:px-5"
              >
                <div className="min-w-0 flex-1 basis-64">
                  <h3 dir="auto" className="text-left font-semibold">
                    {course.title}
                  </h3>
                  <p dir="auto" className="text-left text-ink-2 tabular-nums">
                    {[course.subject, courseFacts(course, tutor.currency)].filter(Boolean).join(" · ")}
                  </p>
                  {course.description ? (
                    <p dir="auto" className="mt-1.5 max-w-[62ch] text-left whitespace-pre-line">
                      {course.description}
                    </p>
                  ) : null}
                </div>
                <Button
                  variant="secondary"
                  className="w-full sm:w-auto"
                  onClick={() => ask(course.id)}
                  aria-disabled={preview || undefined}
                  aria-label={`Ask about ${course.title}`}
                >
                  Ask about this course
                </Button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {preview ? null : (
        <EnquiryDialog
          open={asking !== null}
          onOpenChange={(open) => {
            if (!open) setAsking(null);
          }}
          slug={tutor.slug}
          tutorName={tutor.name}
          courses={tutor.courses.map((course) => ({ id: course.id, title: course.title }))}
          courseId={asking?.courseId ?? null}
          member={member}
        />
      )}
    </>
  );
}

/** Names the browser tab after the tutor, since every /t/<name> address is served the same page. */
export function TutorTitle({ name }: { name: string }) {
  useEffect(() => {
    const before = document.title;
    document.title = `${name} · TutorApp`;
    return () => {
      document.title = before;
    };
  }, [name]);
  return null;
}
