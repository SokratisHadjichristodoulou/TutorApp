"use client";

import { ArrowDown, ArrowUp, Camera, ExternalLink, Eye, EyeOff, MoreHorizontal, Pencil, Plus, Trash2 } from "lucide-react";
import { useId, useRef, useState, useTransition, type FormEvent } from "react";
import { toast } from "sonner";
import { putWithProgress } from "@/components/upload";
import { Button, IconButton, buttonClass } from "@/components/ui/button";
import { ConfirmDialog, Dialog, DialogActions, FormError } from "@/components/ui/dialog";
import { Field, Input, Segmented, Select, Textarea } from "@/components/ui/field";
import { EmptyState, Panel } from "@/components/ui/layout";
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from "@/components/ui/menu";
import { Stamped } from "@/components/ui/stamps";
import { CopyButton } from "@/components/workspace/buttons";
import {
  deleteCourse,
  moveCourse,
  saveCourse,
  saveProfile,
  setCourseHidden,
  setPublished,
} from "@/lib/actions/directory";
import type { TutorCourse, TutorProfile } from "@/lib/db/schema";
import { COURSE_FORMATS, LANGUAGES, LEVEL_IDEAS, MAX_COURSES, slugify, type CourseFormat } from "@/lib/directory";
import { refresh } from "@/lib/live";
import { moneyInput } from "@/lib/money";
import { finishPhotoUpload, removePhoto, startPhotoUpload } from "@/lib/storage";
import { courseFacts } from "./facts";
import { Portrait } from "./portrait";

/* ---------------------------------------------------------------------------------------------- */
/* Published or not                                                                               */
/* ---------------------------------------------------------------------------------------------- */

/**
 * Where the profile stands, and the one switch that makes it public. A profile is listed when
 * the tutor has published it and the site owner has approved the tutor, once.
 */
export function PublishStatus({
  profile,
  visibleCourses,
  address,
}: {
  profile: TutorProfile | null;
  visibleCourses: number;
  /** The full public address of the tutor's page. */
  address: string | null;
}) {
  const [pending, startTransition] = useTransition();
  // The stamp lands once, when this tutor has just changed it.
  const [changed, setChanged] = useState(false);

  if (!profile) {
    return (
      <section className="rounded-panel border border-line bg-surface">
        <EmptyState title="Nothing about you is public">
          Fill in the form below and add the courses you teach. Students can then find you by
          subject, read your page and write to you. You decide when it goes public, and you can
          take it down at any time.
        </EmptyState>
      </section>
    );
  }

  const listed = profile.published && profile.approved;
  const publish = (published: boolean) =>
    startTransition(async () => {
      const result = await setPublished(published);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      setChanged(true);
      toast.success(
        !published
          ? "Unpublished. Your page is no longer public."
          : result.data.approved
            ? "Published. Students can find you now."
            : "Published. It shows in the search once you are approved.",
      );
    });

  return (
    <section
      aria-label="Whether your profile is public"
      className="flex flex-wrap items-center gap-x-5 gap-y-4 rounded-panel border border-line bg-surface px-4 py-4 sm:px-5"
    >
      <div className="min-w-0 flex-1 basis-72">
        {listed ? (
          <Stamped tone="done" land={changed ? "now" : undefined}>
            Published
          </Stamped>
        ) : profile.published ? (
          <Stamped tone="upcoming" land={changed ? "now" : undefined}>
            Waiting for approval
          </Stamped>
        ) : (
          <Stamped tone="quiet">Not published</Stamped>
        )}
        <p className="mt-2 max-w-[60ch] text-ink-2">
          {listed
            ? "Anyone can find you in the search and open your page."
            : profile.published
              ? "Your part is done. Each tutor is approved once before they appear in the search; after that your changes go live straight away."
              : visibleCourses === 0
                ? "Only you can see your profile. Add a course, then publish."
                : "Only you can see your profile. Publish it when it reads the way you want."}
        </p>
        {listed && address ? (
          <p className="mt-1 font-semibold break-all tabular-nums">{address.replace(/^https?:\/\//, "")}</p>
        ) : null}
      </div>
      <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
        {listed && address ? (
          <>
            <CopyButton text={address} done="Link copied">
              Copy link
            </CopyButton>
            <a href={address} target="_blank" rel="noreferrer" className={buttonClass({ variant: "secondary" })}>
              <ExternalLink className="size-4" aria-hidden="true" />
              Open your page
            </a>
          </>
        ) : (
          <a
            href={`/t/${profile.slug}?preview=1`}
            target="_blank"
            rel="noreferrer"
            className={buttonClass({ variant: "secondary" })}
          >
            <Eye className="size-4" aria-hidden="true" />
            Preview
          </a>
        )}
        {profile.published ? (
          <Button variant="secondary" loading={pending} onClick={() => publish(false)}>
            Unpublish
          </Button>
        ) : (
          <Button loading={pending} onClick={() => publish(true)}>
            Publish
          </Button>
        )}
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------------------------------------- */
/* The photo                                                                                      */
/* ---------------------------------------------------------------------------------------------- */

const PHOTO_SIDE = 512;

/**
 * Cuts the middle square out of a picture and shrinks it to 512px, as a JPEG. Drawing it again
 * also leaves behind everything a camera writes into a photo, such as where it was taken.
 */
async function squarePhoto(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = PHOTO_SIDE;
  canvas.height = PHOTO_SIDE;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("This browser cannot prepare the picture.");
  context.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, PHOTO_SIDE, PHOTO_SIDE);
  bitmap.close();
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("This browser cannot prepare the picture."))), "image/jpeg", 0.86),
  );
}

function PhotoField({ name, photoKey, ready }: { name: string; photoKey: string | null; ready: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const [pending, startTransition] = useTransition();

  function choose(file: File | undefined) {
    if (!file) return;
    startTransition(async () => {
      try {
        const picture = await squarePhoto(file);
        const ticket = await startPhotoUpload(picture.size);
        if (!ticket.ok) {
          toast.error(ticket.error);
          return;
        }
        await putWithProgress(ticket.data.url, new File([picture], "photo.jpg", { type: "image/jpeg" }), "image/jpeg", () => {});
        const finished = await finishPhotoUpload(ticket.data.key);
        if (!finished.ok) {
          toast.error(finished.error);
          return;
        }
        refresh();
        toast.success("Photo updated");
      } catch {
        toast.error("That picture couldn't be used. Try a JPEG or PNG photo.");
      } finally {
        if (input.current) input.current.value = "";
      }
    });
  }

  function remove() {
    startTransition(async () => {
      const result = await removePhoto();
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      refresh();
      toast.success("Photo removed");
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-4">
      <Portrait name={name} photo={photoKey} size="lg" />
      <div className="min-w-0">
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            size="sm"
            loading={pending}
            disabled={!ready}
            icon={<Camera className="size-4" aria-hidden="true" />}
            onClick={() => input.current?.click()}
          >
            {photoKey ? "Change photo" : "Add a photo"}
          </Button>
          {photoKey ? (
            <Button variant="ghost" size="sm" disabled={pending} onClick={remove}>
              Remove
            </Button>
          ) : null}
        </div>
        <p className="mt-1.5 text-meta text-ink-3">
          {ready ? "Optional. It is cut to a square and shown on your page and in the search." : "Save your profile first, then add a photo."}
        </p>
        <input
          ref={input}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          tabIndex={-1}
          aria-label="Choose a photo"
          onChange={(event) => choose(event.target.files?.[0])}
        />
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------------------------------------- */
/* About you                                                                                      */
/* ---------------------------------------------------------------------------------------------- */

export function ProfileForm({
  profile,
  accountName,
  origin,
  zone,
}: {
  profile: TutorProfile | null;
  /** The name on the tutor's account, offered as the public name the first time. */
  accountName: string;
  /** "tutorapp.example" - shown in front of the address. */
  origin: string;
  /** "Nicosia time" - what the time zone switch would show. */
  zone: string;
}) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [inPerson, setInPerson] = useState(profile?.inPerson ?? false);
  // Until the first save the address follows the name; after that it is the tutor's to change.
  const [name, setName] = useState(profile?.displayName ?? accountName);
  const [slug, setSlug] = useState(profile?.slug ?? null);
  const address = slug ?? slugify(name);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setError(null);
    startTransition(async () => {
      const result = await saveProfile(form);
      if (!result.ok) return setError(result.error);
      toast.success(profile ? "Profile saved" : "Profile saved. Now add your courses.");
    });
  }

  const tick = "flex cursor-pointer items-start gap-3";
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5">
      <FormError message={error} />

      <PhotoField name={name || accountName} photoKey={profile?.photoKey ?? null} ready={profile !== null} />

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Name on your page" htmlFor="pf-name" hint="It can be shorter than your full name.">
          <Input
            id="pf-name"
            name="displayName"
            required
            maxLength={80}
            value={name}
            onChange={(event) => setName(event.target.value)}
            autoComplete="off"
          />
        </Field>
        <Field label="Your page's address" htmlFor="pf-slug" hint={`${origin}/t/${address}`}>
          <Input
            id="pf-slug"
            name="slug"
            required
            maxLength={40}
            value={address}
            onChange={(event) => setSlug(event.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"))}
            autoCapitalize="none"
            autoComplete="off"
            spellCheck={false}
          />
        </Field>
      </div>

      <Field label="Headline" htmlFor="pf-headline" optional hint="One line under your name, like “Maths and physics, GCSE to IB”.">
        <Input id="pf-headline" name="headline" maxLength={120} defaultValue={profile?.headline ?? ""} autoComplete="off" />
      </Field>

      <Field label="About you" htmlFor="pf-about" optional hint="Your experience, how you teach, who you teach best.">
        <Textarea id="pf-about" name="about" rows={6} maxLength={2000} defaultValue={profile?.about ?? ""} />
      </Field>

      <fieldset className="rounded-control border border-line p-3 sm:p-4">
        <legend className="px-1 text-meta font-semibold text-ink-2">How you teach</legend>
        <div className="flex flex-col gap-3">
          <label className={tick}>
            <input type="checkbox" name="online" defaultChecked={profile?.online ?? true} className="mt-0.5 size-5 shrink-0 cursor-pointer accent-primary" />
            <span className="font-semibold">Online</span>
          </label>
          <label className={tick}>
            <input
              type="checkbox"
              name="inPerson"
              checked={inPerson}
              onChange={(event) => setInPerson(event.target.checked)}
              className="mt-0.5 size-5 shrink-0 cursor-pointer accent-primary"
            />
            <span className="font-semibold">In person</span>
          </label>
          {inPerson ? (
            <Field label="Where" htmlFor="pf-city" hint="A town or an area, never your street address." className="max-w-sm">
              <Input id="pf-city" name="city" maxLength={80} defaultValue={profile?.city ?? ""} autoComplete="off" placeholder="Nicosia" />
            </Field>
          ) : null}
          <label className={tick}>
            <input
              type="checkbox"
              name="showTimezone"
              defaultChecked={profile?.showTimezone ?? true}
              className="mt-0.5 size-5 shrink-0 cursor-pointer accent-primary"
            />
            <span>
              <span className="font-semibold">Show my time zone</span>
              <span className="block text-meta text-ink-2">
                Students online see “{zone}”, so they know when your lessons fall for them.
              </span>
            </span>
          </label>
        </div>
      </fieldset>

      <fieldset className="rounded-control border border-line p-3 sm:p-4">
        <legend className="px-1 text-meta font-semibold text-ink-2">Languages you teach in</legend>
        <ul className="grid grid-cols-2 gap-x-4 sm:grid-cols-3">
          {LANGUAGES.map((language) => (
            <li key={language}>
              <label className="flex min-h-11 cursor-pointer items-center gap-3 sm:min-h-9">
                <input
                  type="checkbox"
                  name="languages"
                  value={language}
                  defaultChecked={profile?.languages.includes(language) ?? false}
                  className="size-5 shrink-0 cursor-pointer accent-primary"
                />
                {language}
              </label>
            </li>
          ))}
        </ul>
      </fieldset>

      <div>
        <Button type="submit" loading={pending}>
          Save profile
        </Button>
      </div>
    </form>
  );
}

/* ---------------------------------------------------------------------------------------------- */
/* Courses                                                                                        */
/* ---------------------------------------------------------------------------------------------- */

const LENGTHS = [30, 45, 60, 75, 90, 120];

function CourseDialog({
  open,
  onOpenChange,
  course,
  currency,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  course?: TutorCourse;
  currency: string;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange} title={course ? "Edit course" : "Add a course"} wide>
      <CourseForm course={course} currency={currency} onClose={() => onOpenChange(false)} />
    </Dialog>
  );
}

function CourseForm({ course, currency, onClose }: { course?: TutorCourse; currency: string; onClose: () => void }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [format, setFormat] = useState<CourseFormat>(course?.format ?? "one_to_one");
  const levels = useId();

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setError(null);
    startTransition(async () => {
      const result = await saveCourse(course?.id ?? null, form);
      if (!result.ok) return setError(result.error);
      onClose();
      toast.success(course ? "Course saved" : "Course added");
    });
  }

  const lengths =
    course?.minutes && !LENGTHS.includes(course.minutes) ? [...LENGTHS, course.minutes].sort((a, b) => a - b) : LENGTHS;
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <FormError message={error} />

      <Field label="Title" htmlFor="co-title" hint="What a student would search for.">
        <Input id="co-title" name="title" required maxLength={120} defaultValue={course?.title ?? ""} autoComplete="off" autoFocus={!course} placeholder="GCSE Maths" />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Subject" htmlFor="co-subject">
          <Input id="co-subject" name="subject" required maxLength={60} defaultValue={course?.subject ?? ""} autoComplete="off" placeholder="Maths" />
        </Field>
        <Field label="Level" htmlFor="co-level" optional>
          <Input id="co-level" name="level" maxLength={60} defaultValue={course?.level ?? ""} autoComplete="off" list={levels} placeholder="GCSE" />
          <datalist id={levels}>
            {LEVEL_IDEAS.map((level) => (
              <option key={level} value={level} />
            ))}
          </datalist>
        </Field>
      </div>

      <div className="flex flex-col gap-1.5">
        <span className="text-meta font-semibold text-ink">Taught</span>
        <Segmented name="format" label="How the course is taught" value={format} onChange={setFormat} options={COURSE_FORMATS} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Lesson length" htmlFor="co-minutes">
          <Select id="co-minutes" name="minutes" defaultValue={course?.minutes ?? ""}>
            <option value="">Not stated</option>
            {lengths.map((value) => (
              <option key={value} value={value}>
                {value} minutes
              </option>
            ))}
          </Select>
        </Field>
        <Field label={`Price of one lesson (${currency})`} htmlFor="co-price" optional hint="Leave empty to agree it in conversation.">
          <Input id="co-price" name="price" inputMode="decimal" autoComplete="off" defaultValue={moneyInput(course?.priceCents)} placeholder="40" />
        </Field>
      </div>

      <Field label="A few words" htmlFor="co-description" optional hint="What the course covers and who it is for.">
        <Textarea id="co-description" name="description" rows={3} maxLength={600} defaultValue={course?.description ?? ""} />
      </Field>

      <DialogActions>
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" loading={pending}>
          {course ? "Save course" : "Add course"}
        </Button>
      </DialogActions>
    </form>
  );
}

function AddCourseButton({ onClick, size }: { onClick: () => void; size?: "sm" | "md" }) {
  return (
    <Button size={size} variant="secondary" icon={<Plus className="size-4" aria-hidden="true" />} onClick={onClick}>
      Add a course
    </Button>
  );
}

/**
 * The Courses panel. Its one "Add a course" dialog belongs to the panel, not to the button that
 * opened it: the first course replaces the empty list (and the button in it) as soon as the list
 * reloads, and a dialog owned by that button would vanish with it, half filled in.
 */
export function CoursesPanel({
  courses,
  currency,
  ready,
}: {
  courses: TutorCourse[];
  currency: string;
  /** The profile exists, so courses have something to belong to. */
  ready: boolean;
}) {
  const [adding, setAdding] = useState(false);
  const add = () => setAdding(true);
  return (
    <Panel
      title="Courses"
      flush
      action={
        ready && courses.length > 0 && courses.length < MAX_COURSES ? <AddCourseButton size="sm" onClick={add} /> : null
      }
    >
      <CourseList courses={courses} currency={currency} ready={ready} onAdd={add} />
      <CourseDialog open={adding} onOpenChange={setAdding} currency={currency} />
    </Panel>
  );
}

function CourseRow({
  course,
  currency,
  first,
  last,
}: {
  course: TutorCourse;
  currency: string;
  first: boolean;
  last: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [pending, startTransition] = useTransition();
  const run = (action: () => Promise<{ ok: true } | { ok: false; error: string }>, said?: string) =>
    startTransition(async () => {
      const result = await action();
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      if (said) toast.success(said);
    });

  return (
    <li className="flex items-center gap-3 border-b border-line px-4 py-3 last:border-b-0 sm:px-5">
      <div className="min-w-0 flex-1">
        <p dir="auto" className={course.hidden ? "text-left font-semibold text-ink-3" : "text-left font-semibold"}>
          {course.title}
        </p>
        <p dir="auto" className="text-left text-ink-2 tabular-nums">
          {[course.subject, courseFacts(course, currency)].filter(Boolean).join(" · ")}
        </p>
      </div>
      {course.hidden ? <Stamped tone="quiet">Hidden</Stamped> : null}
      <Menu>
        <MenuTrigger
          render={
            <IconButton label={`More for ${course.title}`} disabled={pending}>
              <MoreHorizontal className="size-5" aria-hidden="true" />
            </IconButton>
          }
        />
        <MenuContent>
          <MenuItem onClick={() => setEditing(true)}>
            <Pencil aria-hidden="true" />
            Edit
          </MenuItem>
          {first ? null : (
            <MenuItem onClick={() => run(() => moveCourse(course.id, "up"))}>
              <ArrowUp aria-hidden="true" />
              Move up
            </MenuItem>
          )}
          {last ? null : (
            <MenuItem onClick={() => run(() => moveCourse(course.id, "down"))}>
              <ArrowDown aria-hidden="true" />
              Move down
            </MenuItem>
          )}
          <MenuItem
            onClick={() =>
              run(() => setCourseHidden(course.id, !course.hidden), course.hidden ? "Back on your page" : "Hidden from your page")
            }
          >
            {course.hidden ? <Eye aria-hidden="true" /> : <EyeOff aria-hidden="true" />}
            {course.hidden ? "Show on my page" : "Hide from my page"}
          </MenuItem>
          <MenuSeparator />
          <MenuItem danger onClick={() => setDeleting(true)}>
            <Trash2 aria-hidden="true" />
            Delete
          </MenuItem>
        </MenuContent>
      </Menu>
      <CourseDialog open={editing} onOpenChange={setEditing} course={course} currency={currency} />
      <ConfirmDialog
        open={deleting}
        onOpenChange={setDeleting}
        title={`Delete ${course.title}?`}
        confirmLabel="Delete course"
        pending={pending}
        onConfirm={() =>
          startTransition(async () => {
            const result = await deleteCourse(course.id);
            if (!result.ok) {
              toast.error(result.error);
              return;
            }
            setDeleting(false);
            toast.success("Course deleted");
          })
        }
      >
        <p>It leaves your page and the search. Requests about it stay in your inbox.</p>
      </ConfirmDialog>
    </li>
  );
}

function CourseList({
  courses,
  currency,
  ready,
  onAdd,
}: {
  courses: TutorCourse[];
  currency: string;
  ready: boolean;
  onAdd: () => void;
}) {
  if (courses.length === 0) {
    return (
      <EmptyState title="No courses yet" action={ready ? <AddCourseButton onClick={onAdd} /> : undefined}>
        {ready
          ? "A course is what students search for: “GCSE Maths”, “IB Physics HL”, “French conversation for adults”. Add each one you teach."
          : "Save your profile above first. Then list each course you teach here."}
      </EmptyState>
    );
  }
  return (
    <ul>
      {courses.map((course, index) => (
        <CourseRow key={course.id} course={course} currency={currency} first={index === 0} last={index === courses.length - 1} />
      ))}
      {courses.length >= MAX_COURSES ? (
        <li className="px-4 py-3 text-ink-2 sm:px-5">A profile can list up to {MAX_COURSES} courses.</li>
      ) : null}
    </ul>
  );
}
