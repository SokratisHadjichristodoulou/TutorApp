"use client";

import clsx from "clsx";
import { Download, FileText, FolderOpen, Image as ImageIcon, Link2, Search, StickyNote, Upload } from "lucide-react";
import { useId, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input, Segmented } from "@/components/ui/field";
import { MAX_UPLOAD_BYTES, fileKind, putWithProgress, readableSize } from "@/components/upload";
import { finishStudentUpload, startStudentUpload } from "@/lib/actions/materials";
import type { StudentPage } from "@/lib/data/portal";
import { fileIntoLessons, type ShelfEntry } from "@/lib/shelf";
import { dayKey, fmtDate } from "@/lib/time";

export type StudentMaterial = {
  id: string;
  kind: "file" | "link" | "note";
  title: string;
  url: string | null;
  body: string | null;
  fileName: string | null;
  mimeType: string | null;
  sizeBytes: number | null;
  /** Sent in by the student, through this page. */
  fromStudent: boolean;
  dateLabel: string;
  /** "November 2026": the heading this item is filed under. */
  month: string;
  /** The lesson it is filed under, if any: files the tutor uploaded together. */
  setId: string | null;
  lesson: { id: string; title: string; description: string | null } | null;
  /** When it was added, for ordering: milliseconds. */
  at: number;
};

/** One material of a student page, as the shelf shows it, with dates in the time zone `tz`. */
export function shelfItem(m: StudentPage["materials"][number], tz: string, today: string): StudentMaterial {
  const month = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: tz });
  return {
    id: m.id,
    kind: m.kind,
    title: m.title,
    url: m.url,
    body: m.body,
    fileName: m.fileName,
    mimeType: m.mimeType,
    sizeBytes: m.sizeBytes,
    fromStudent: m.fromFamily,
    dateLabel: fmtDate(dayKey(m.createdAt, tz), today),
    month: month.format(m.createdAt),
    setId: m.lesson ? m.lesson.id : null,
    lesson: m.lesson,
    at: m.createdAt.getTime(),
  };
}

type ShelfLesson = { id: string; title: string; description: string | null; at: number };

/** The tutor's lessons, from the files filed under them. A lesson shows where its newest file does. */
function shelf(items: StudentMaterial[]) {
  const lessons = new Map<string, ShelfLesson>();
  for (const item of items) if (item.lesson && !lessons.has(item.lesson.id)) lessons.set(item.lesson.id, { ...item.lesson, at: 0 });
  return fileIntoLessons(items, [...lessons.values()]);
}

type Filter = "all" | "tutor" | "student";

/**
 * The student's shelf: everything the tutor shared and everything the student sent in, newest
 * first and filed by month, with a filter and a search for finding an old worksheet again.
 */
export function StudentMaterials({
  token,
  tutorFirstName,
  items,
}: {
  token: string;
  tutorFirstName: string;
  items: StudentMaterial[];
}) {
  const input = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<{ name: string; fraction: number } | null>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [dragging, setDragging] = useState(false);
  // A home page can hold one shelf per tutor: each filter is its own set of choices.
  const filterName = `materials-filter-${useId()}`;

  async function upload(files: File[]) {
    for (const file of files) {
      if (file.size > MAX_UPLOAD_BYTES) {
        toast.error(`${file.name} is larger than 25 MB.`);
        continue;
      }
      if (file.size === 0) {
        toast.error(`${file.name} is empty.`);
        continue;
      }
      setProgress({ name: file.name, fraction: 0 });
      try {
        const started = await startStudentUpload({
          token,
          fileName: file.name,
          size: file.size,
          contentType: file.type,
        });
        if (!started.ok) throw new Error(started.error);
        await putWithProgress(started.data.url, file, started.data.contentType, (fraction) =>
          setProgress({ name: file.name, fraction }),
        );
        const finished = await finishStudentUpload({
          token,
          key: started.data.key,
          fileName: file.name,
          contentType: started.data.contentType,
        });
        if (!finished.ok) throw new Error(finished.error);
        toast.success(`Sent to ${tutorFirstName}`);
        // Show what was just sent, whatever filter was on.
        setFilter((current) => (current === "tutor" ? "all" : current));
        setQuery("");
      } catch (error) {
        toast.error(
          error instanceof Error && error.message
            ? error.message
            : `${file.name} didn't upload. Try again.`,
        );
      } finally {
        setProgress(null);
      }
    }
  }

  const fromTutor = items.filter((item) => !item.fromStudent).length;
  const fromStudent = items.length - fromTutor;

  const groups = useMemo(() => {
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const shown = items.filter((item) => {
      if (filter === "tutor" && item.fromStudent) return false;
      if (filter === "student" && !item.fromStudent) return false;
      if (words.length === 0) return true;
      // A lesson's title and description find every file in it.
      const lesson = item.lesson ? `${item.lesson.title} ${item.lesson.description ?? ""}` : "";
      const text = `${item.title} ${item.fileName ?? ""} ${item.body ?? ""} ${lesson}`.toLowerCase();
      return words.every((word) => text.includes(word));
    });
    // Filed by month, a lesson under the month of its newest file.
    const byMonth: { month: string; entries: Entry[] }[] = [];
    for (const entry of shelf(shown)) {
      const month = entry.kind === "lesson" ? (entry.newest?.month ?? "") : entry.item.month;
      const last = byMonth[byMonth.length - 1];
      if (last && last.month === month) last.entries.push(entry);
      else byMonth.push({ month, entries: [entry] });
    }
    return byMonth;
  }, [items, filter, query]);

  const filtering = filter !== "all" || query.trim() !== "";

  return (
    <div>
      {/* Sending work in is the one thing a student does here, so it leads. */}
      <div
        onDragOver={(event) => {
          if (!event.dataTransfer.types.includes("Files")) return;
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          if (!event.dataTransfer.types.includes("Files")) return;
          event.preventDefault();
          setDragging(false);
          const files = Array.from(event.dataTransfer.files);
          if (files.length > 0 && !progress) void upload(files);
        }}
        className={clsx(
          "flex flex-wrap items-center justify-between gap-x-5 gap-y-3 border-b px-4 py-4 transition-[background-color,border-color] duration-150 ease-out sm:px-5",
          dragging ? "border-upcoming-line bg-upcoming-soft" : "border-line",
        )}
      >
        <div className="min-w-0 max-w-[46ch]">
          <p className="font-semibold">Send your work to {tutorFirstName}</p>
          <p className="text-ink-2">
            Finished homework, a photo of your notes, a question on paper. Up to 25 MB per file.
          </p>
        </div>
        <div className="w-full sm:w-auto">
          <Button
            variant="primary"
            size="lg"
            className="w-full sm:w-auto"
            loading={progress !== null}
            icon={<Upload className="size-5" aria-hidden="true" />}
            onClick={() => input.current?.click()}
          >
            {progress ? `Sending ${Math.round(progress.fraction * 100)}%` : "Upload a file"}
          </Button>
          <input
            ref={input}
            type="file"
            multiple
            className="sr-only"
            tabIndex={-1}
            aria-hidden="true"
            onChange={(event) => {
              const files = Array.from(event.target.files ?? []);
              event.target.value = "";
              if (files.length > 0) void upload(files);
            }}
          />
          {progress ? (
            <div
              role="progressbar"
              aria-label={`Sending ${progress.name}`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(progress.fraction * 100)}
              className="mt-2 h-1.5 overflow-hidden rounded-full bg-sunken"
            >
              <div
                className="h-full origin-left rounded-full bg-primary transition-[scale] duration-200 ease-linear"
                style={{ scale: `${Math.max(progress.fraction, 0.03)} 1` }}
              />
            </div>
          ) : null}
        </div>
      </div>

      {items.length > 0 ? (
        <div className="sep flex flex-wrap items-center gap-3 px-4 py-3 [--sep-inset:0] sm:px-5">
          <div className="min-w-0 flex-1 basis-64">
            <Segmented
              name={filterName}
              label="Show"
              value={filter}
              onChange={setFilter}
              options={[
                { value: "all", label: `All ${items.length}` },
                { value: "tutor", label: `From ${tutorFirstName} ${fromTutor}` },
                { value: "student", label: `From you ${fromStudent}` },
              ]}
            />
          </div>
          {items.length > 5 ? (
            <div className="relative min-w-0 flex-1 basis-52">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-3"
                aria-hidden="true"
              />
              <Input
                type="search"
                aria-label={`Search your materials from ${tutorFirstName}`}
                placeholder="Search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                className="pl-9"
              />
            </div>
          ) : null}
        </div>
      ) : null}

      {items.length === 0 ? (
        <p className="px-4 py-8 text-ink-2 sm:px-5">
          Worksheets, notes and links from {tutorFirstName} will appear here, and so will anything
          you send in.
        </p>
      ) : groups.length === 0 ? (
        <div className="flex flex-col items-start gap-3 px-4 py-8 sm:px-5">
          <p className="text-ink-2">
            {query.trim() ? `Nothing matches "${query.trim()}".` : "Nothing here yet."}
          </p>
          {filtering ? (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setFilter("all");
                setQuery("");
              }}
            >
              Show everything
            </Button>
          ) : null}
        </div>
      ) : (
        groups.map((group) => (
          <section key={group.month} aria-label={group.month}>
            <h3 className="sep bg-ground px-4 py-1.5 text-meta font-semibold text-ink-2 [--sep-inset:0] sm:px-5">
              {group.month}
            </h3>
            <ul>
              <EntryList entries={group.entries} token={token} />
            </ul>
          </section>
        ))
      )}
    </div>
  );
}

type Entry = ShelfEntry<StudentMaterial, ShelfLesson>;

function EntryList({ entries, token }: { entries: Entry[]; token: string }) {
  return entries.map((entry) =>
    entry.kind === "lesson" ? (
      <LessonBlock key={entry.lesson.id} lesson={entry.lesson} items={entry.items} token={token} />
    ) : (
      <MaterialRow key={entry.item.id} item={entry.item} token={token} />
    ),
  );
}

/** A list of materials, filed into the tutor's lessons: what a group shares, on its card. */
export function ShelfEntries({ items, token }: { items: StudentMaterial[]; token: string }) {
  return <EntryList entries={shelf(items)} token={token} />;
}

/** A lesson: its title and the tutor's few words, then its files. */
function LessonBlock({ lesson, items, token }: { lesson: ShelfLesson; items: StudentMaterial[]; token: string }) {
  const newest = items.reduce<StudentMaterial | null>((a, b) => (!a || b.at > a.at ? b : a), null);
  return (
    <li aria-label={`Lesson: ${lesson.title}`} className="sep bg-ground/60">
      <div className="flex items-start gap-3 px-4 pt-3.5 pb-2 sm:px-5">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-control bg-done-soft text-done">
          <FolderOpen className="size-5" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <h3 dir="auto" className="line-clamp-2 text-left font-semibold break-words">
            {lesson.title}
          </h3>
          <p className="text-ink-2 tabular-nums">
            {items.length} {items.every((item) => item.kind === "file") ? "file" : "item"}
            {items.length === 1 ? "" : "s"}
            {newest ? ` · ${newest.dateLabel}` : ""}
          </p>
          {lesson.description ? (
            <p dir="auto" className="mt-1.5 text-left whitespace-pre-wrap">
              {lesson.description}
            </p>
          ) : null}
        </div>
      </div>
      <ul
        aria-label={`In ${lesson.title}`}
        className="mr-3 mb-3 ml-4 rounded-[12px] bg-ground sm:mr-5 sm:ml-[4.5rem]"
      >
        {items.map((item) => (
          <MaterialRow key={item.id} item={item} token={token} nested />
        ))}
      </ul>
    </li>
  );
}

/** One item on the student's page: their own shelf, or a group's list. */
export function MaterialRow({ item, token, nested }: { item: StudentMaterial; token: string; nested?: boolean }) {
  const Icon =
    item.kind === "link"
      ? Link2
      : item.kind === "note"
        ? StickyNote
        : item.mimeType?.startsWith("image/")
          ? ImageIcon
          : FileText;
  const href =
    item.kind === "file" ? `/s/${token}/files/${item.id}` : item.kind === "link" ? item.url : null;
  const meta = [
    item.kind === "file" ? fileKind(item.fileName, item.mimeType) : item.kind === "link" ? "Link" : "Note",
    item.kind === "file" ? readableSize(item.sizeBytes) : null,
    item.dateLabel,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <li className="sep">
      <div className={clsx("flex items-center gap-3", nested ? "py-2 pr-1.5 pl-3" : "px-4 py-3 sm:px-5")}>
        <span className="flex size-10 shrink-0 items-center justify-center rounded-control bg-sunken text-ink-2">
          <Icon className="size-5" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          {href ? (
            <a
              href={href}
              target="_blank"
              rel="noreferrer"
              dir="auto"
              className="line-clamp-2 text-left font-semibold break-words underline"
            >
              {item.title}
            </a>
          ) : (
            <p dir="auto" className="line-clamp-2 text-left font-semibold break-words">
              {item.title}
            </p>
          )}
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-ink-2 tabular-nums">
            {item.fromStudent ? <span className="stamp stamp-upcoming">Sent by you</span> : null}
            {meta}
          </p>
        </div>
        {item.kind === "file" ? (
          <a
            href={`/s/${token}/files/${item.id}?download=1`}
            aria-label={`Download ${item.title}`}
            title="Download"
            className="inline-flex size-11 shrink-0 items-center justify-center rounded-control text-ink-2 transition-[background-color,color,scale] duration-150 ease-out hover:bg-sunken hover:text-ink active:scale-[0.95]"
          >
            <Download className="size-5" aria-hidden="true" />
          </a>
        ) : null}
      </div>
      {item.kind === "note" && item.body ? (
        <p
          dir="auto"
          className={clsx(
            "mb-3 rounded-control bg-ground px-3 py-2.5 text-left whitespace-pre-wrap",
            nested ? "mr-3 ml-[3.75rem]" : "mx-4 sm:mr-5 sm:ml-[4.5rem]",
          )}
        >
          {item.body}
        </p>
      ) : null}
    </li>
  );
}
