"use client";

import clsx from "clsx";
import {
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FilePlus,
  FileText,
  FolderInput,
  FolderOpen,
  FolderPlus,
  Image as ImageIcon,
  Link2,
  MoreHorizontal,
  Pencil,
  StickyNote,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
  useTransition,
  type DragEvent,
  type FormEvent,
} from "react";
import { toast } from "sonner";
import { Button, IconButton } from "@/components/ui/button";
import { ConfirmDialog, Dialog, DialogActions, FormError } from "@/components/ui/dialog";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { EmptyState } from "@/components/ui/layout";
import { Menu, MenuContent, MenuItem, MenuLink, MenuSeparator, MenuTrigger } from "@/components/ui/menu";
import { Stamped } from "@/components/ui/stamps";
import { MAX_UPLOAD_BYTES, fileKind, putWithProgress, readableSize } from "@/components/upload";
import {
  addLink,
  addNote,
  createMaterialSet,
  deleteMaterial,
  deleteMaterialSet,
  finishUpload,
  moveMaterials,
  renameMaterial,
  setMaterialSetShared,
  setMaterialShared,
  startUpload,
  updateMaterialSet,
} from "@/lib/actions/materials";
import { fileIntoLessons } from "@/lib/shelf";
import type { Material, MaterialSet } from "@/lib/db/schema";
import type { MaterialOwner } from "@/lib/storage";
import { dayKey, fmtDate } from "@/lib/time";

export type MaterialItem = {
  id: string;
  kind: "file" | "link" | "note";
  title: string;
  url: string | null;
  body: string | null;
  fileName: string | null;
  mimeType: string | null;
  sizeBytes: number | null;
  fromFamily: boolean;
  shared: boolean;
  dateLabel: string;
  /** The lesson it is filed under, if any. */
  setId: string | null;
  /** When it was added, for ordering: milliseconds. */
  at: number;
};

/** A lesson on the shelf: files uploaded together under one title and a few words. */
export type MaterialLesson = {
  id: string;
  title: string;
  description: string | null;
  dateLabel: string;
  at: number;
};

/** A material as the panel shows it, dated in the tutor's time zone. */
export const toMaterialItem = (m: Material, timezone: string, today: string): MaterialItem => ({
  id: m.id,
  kind: m.kind,
  title: m.title,
  url: m.url,
  body: m.body,
  fileName: m.fileName,
  mimeType: m.mimeType,
  sizeBytes: m.sizeBytes,
  fromFamily: m.fromFamily,
  shared: m.shared,
  dateLabel: fmtDate(dayKey(m.createdAt, timezone), today),
  setId: m.setId,
  at: m.createdAt.getTime(),
});

export const toMaterialLesson = (l: MaterialSet, timezone: string, today: string): MaterialLesson => ({
  id: l.id,
  title: l.title,
  description: l.description,
  dateLabel: fmtDate(dayKey(l.createdAt, timezone), today),
  at: l.createdAt.getTime(),
});

type Uploading = { key: string; name: string; progress: number };

/** The items the tutor has ticked, to put into a lesson together. */
type Selection = {
  selected: ReadonlySet<string>;
  toggle: (id: string) => void;
  /** Ticks or unticks several at once: every item of a lesson. */
  setMany: (ids: string[], on: boolean) => void;
};
const SelectionContext = createContext<Selection>({ selected: new Set(), toggle: () => {}, setMany: () => {} });
type Upload = (files: File[], lesson?: { id: string; title: string }) => Promise<void>;

/** Who sees the materials: "the student", or every student of a group. */
const audience = (owner: MaterialOwner) => ("groupId" in owner ? "the group" : "the student");

function KindIcon({ item }: { item: Pick<MaterialItem, "kind" | "mimeType"> }) {
  const Icon =
    item.kind === "link" ? Link2 : item.kind === "note" ? StickyNote : item.mimeType?.startsWith("image/") ? ImageIcon : FileText;
  return (
    <span className="flex size-10 shrink-0 items-center justify-center rounded-control bg-sunken text-ink-2">
      <Icon className="size-5" aria-hidden="true" />
    </span>
  );
}

/**
 * A student's materials, or a group's, which every student in the group finds on their page.
 * Files can be filed together as a lesson, with a title and a few words about it.
 */
export function MaterialsPanel({
  owner,
  items,
  lessons = [],
}: {
  owner: MaterialOwner;
  items: MaterialItem[];
  lessons?: MaterialLesson[];
}) {
  const input = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState<Uploading[]>([]);
  const [dragging, setDragging] = useState(false);
  const [adding, setAdding] = useState<"link" | "note" | null>(null);
  const [newLesson, setNewLesson] = useState(false);
  const [picked, setPicked] = useState<ReadonlySet<string>>(() => new Set());
  const [filing, setFiling] = useState(false);
  const [taking, startTaking] = useTransition();
  const toggle = useCallback(
    (id: string) =>
      setPicked((current) => {
        const next = new Set(current);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        return next;
      }),
    [],
  );
  const setMany = useCallback(
    (ids: string[], on: boolean) =>
      setPicked((current) => {
        const next = new Set(current);
        for (const id of ids) {
          if (on) next.add(id);
          else next.delete(id);
        }
        return next;
      }),
    [],
  );
  // Only what is still on the shelf: a deleted item drops out of the selection by itself.
  const selected = items.filter((item) => picked.has(item.id));
  const clearSelection = () => setPicked(new Set());

  const upload: Upload = async (files, lesson) => {
    let added = 0;
    for (const file of files) {
      const key = `${file.name}:${file.size}:${Date.now()}`;
      if (file.size > MAX_UPLOAD_BYTES) {
        toast.error(`${file.name} is larger than 25 MB.`);
        continue;
      }
      if (file.size === 0) {
        toast.error(`${file.name} is empty.`);
        continue;
      }
      setUploading((list) => [...list, { key, name: file.name, progress: 0 }]);
      try {
        const started = await startUpload({
          ...owner,
          fileName: file.name,
          size: file.size,
          contentType: file.type,
        });
        if (!started.ok) throw new Error(started.error);
        await putWithProgress(started.data.url, file, started.data.contentType, (progress) =>
          setUploading((list) => list.map((u) => (u.key === key ? { ...u, progress } : u))),
        );
        const finished = await finishUpload({
          ...owner,
          key: started.data.key,
          fileName: file.name,
          contentType: started.data.contentType,
          ...(lesson ? { setId: lesson.id } : {}),
        });
        if (!finished.ok) throw new Error(finished.error);
        added += 1;
        // A lesson's files get one message at the end, not one each.
        if (!lesson) toast.success(`${file.name} added`);
      } catch (error) {
        toast.error(error instanceof Error && error.message ? `${file.name}: ${error.message}` : `${file.name} didn't upload. Try again.`);
      } finally {
        setUploading((list) => list.filter((u) => u.key !== key));
      }
    }
    if (lesson && added > 0) toast.success(`${added} ${added === 1 ? "file" : "files"} added to ${lesson.title}`);
  };

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    const files = Array.from(event.dataTransfer.files);
    if (files.length > 0) void upload(files);
  }

  const entries = fileIntoLessons(items, lessons);

  return (
    <div
      onDragOver={(event) => {
        if (event.dataTransfer.types.includes("Files")) {
          event.preventDefault();
          setDragging(true);
        }
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false);
      }}
      onDrop={onDrop}
      className={clsx(
        "rounded-panel border bg-surface transition-[border-color] duration-150 ease-out",
        dragging ? "border-focus ring-[3px] ring-focus/25" : "border-line",
      )}
    >
      <div className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-3 sm:px-5">
        <Button icon={<Upload className="size-4" aria-hidden="true" />} onClick={() => input.current?.click()}>
          Upload files
        </Button>
        <Button variant="secondary" icon={<FolderPlus className="size-4" aria-hidden="true" />} onClick={() => setNewLesson(true)}>
          Upload a lesson
        </Button>
        <Button variant="secondary" icon={<Link2 className="size-4" aria-hidden="true" />} onClick={() => setAdding("link")}>
          Add a link
        </Button>
        <Button variant="secondary" icon={<StickyNote className="size-4" aria-hidden="true" />} onClick={() => setAdding("note")}>
          Write a note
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
        <p className="ml-auto hidden text-meta text-ink-3 xl:block">or drop files anywhere here · 25 MB each</p>
      </div>

      {/* Stays in view while scrolling, under the phone's own top bar. */}
      {selected.length > 0 ? (
        <div
          role="region"
          aria-label="Selected items"
          className="sticky top-[calc(3.5rem+env(safe-area-inset-top))] z-10 flex flex-wrap items-center gap-2 border-b border-upcoming-line bg-upcoming-soft px-4 py-2.5 sm:px-5 lg:top-0"
        >
          <p className="mr-1 font-semibold tabular-nums">{selected.length} selected</p>
          <Button size="sm" icon={<FolderInput className="size-4" aria-hidden="true" />} onClick={() => setFiling(true)}>
            Add to a lesson
          </Button>
          {selected.some((item) => item.setId) ? (
            <Button
              size="sm"
              variant="secondary"
              loading={taking}
              onClick={() =>
                startTaking(async () => {
                  const result = await moveMaterials(
                    selected.filter((item) => item.setId).map((item) => item.id),
                    null,
                  );
                  if (!result.ok) return void toast.error(result.error);
                  toast.success("Taken out of the lesson");
                  clearSelection();
                })
              }
            >
              Take out of lesson
            </Button>
          ) : null}
          <Button size="sm" variant="ghost" className="ml-auto" onClick={clearSelection}>
            Clear
          </Button>
        </div>
      ) : null}

      {uploading.length > 0 ? (
        <ul aria-label="Uploading">
          {uploading.map((u) => (
            <li key={u.key} className="flex items-center gap-3 border-b border-line px-4 py-3 sm:px-5">
              <KindIcon item={{ kind: "file", mimeType: null }} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{u.name}</p>
                <div
                  role="progressbar"
                  aria-label={`Uploading ${u.name}`}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round(u.progress * 100)}
                  className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-sunken"
                >
                  <div
                    className="h-full origin-left rounded-full bg-primary transition-[scale] duration-200 ease-linear"
                    style={{ scale: `${Math.max(u.progress, 0.03)} 1` }}
                  />
                </div>
              </div>
              <span className="w-10 text-right text-meta text-ink-2 tabular-nums">{Math.round(u.progress * 100)}%</span>
            </li>
          ))}
        </ul>
      ) : null}

      {entries.length === 0 && uploading.length === 0 ? (
        <EmptyState title="Nothing shared yet">
          {"groupId" in owner
            ? "Worksheets, past papers, links and notes you add here appear on the page of every student in the group, under the group. Upload a lesson to keep its files together, with a few words about it."
            : "Worksheets, past papers, links and notes you add here appear on the student's page. Upload a lesson to keep its files together, with a few words about it. Students can send files back, like finished homework."}
        </EmptyState>
      ) : (
        <SelectionContext value={{ selected: picked, toggle, setMany }}>
          <ul>
            {entries.map((entry) =>
              entry.kind === "lesson" ? (
                <LessonBlock
                  key={entry.lesson.id}
                  lesson={entry.lesson}
                  items={entry.items}
                  owner={owner}
                  lessons={lessons}
                  upload={upload}
                />
              ) : (
                <MaterialRow key={entry.item.id} item={entry.item} owner={owner} lessons={lessons} />
              ),
            )}
          </ul>
        </SelectionContext>
      )}

      <AddDialog kind={adding} owner={owner} onClose={() => setAdding(null)} />
      <LessonDialog open={newLesson} owner={owner} onClose={() => setNewLesson(false)} upload={upload} />
      <FileIntoLessonDialog
        open={filing}
        onClose={() => setFiling(false)}
        onDone={clearSelection}
        owner={owner}
        items={selected}
        lessons={lessons}
      />
    </div>
  );
}

/** A lesson on the shelf: its title and description, then its files, set in under it. */
function LessonBlock({
  lesson,
  items,
  owner,
  lessons,
  upload,
}: {
  lesson: MaterialLesson;
  items: MaterialItem[];
  owner: MaterialOwner;
  lessons: MaterialLesson[];
  upload: Upload;
}) {
  const who = audience(owner);
  const input = useRef<HTMLInputElement>(null);
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [pending, startTransition] = useTransition();
  const hidden = items.length > 0 && items.every((item) => !item.shared);
  const noun = items.every((item) => item.kind === "file") ? "file" : "item";
  const files = `${items.length} ${noun}${items.length === 1 ? "" : "s"}`;
  const { selected, setMany } = useContext(SelectionContext);
  const ticked = items.filter((item) => selected.has(item.id)).length;
  const all = items.length > 0 && ticked === items.length;

  return (
    <li
      aria-label={`Lesson: ${lesson.title}`}
      onDragOver={(event) => {
        if (!event.dataTransfer.types.includes("Files")) return;
        event.preventDefault();
        event.stopPropagation();
        setDragging(true);
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false);
      }}
      onDrop={(event) => {
        if (!event.dataTransfer.types.includes("Files")) return;
        // Dropped on a lesson: the files go into it.
        event.preventDefault();
        event.stopPropagation();
        setDragging(false);
        const dropped = Array.from(event.dataTransfer.files);
        if (dropped.length > 0) void upload(dropped, lesson);
      }}
      className={clsx(
        "border-b border-line transition-[background-color] duration-150 ease-out last:border-b-0",
        dragging ? "bg-upcoming-soft" : "bg-ground/60",
      )}
    >
      <div className="flex items-start gap-3 pt-3.5 pr-4 pb-2 pl-2.5 sm:pr-5 sm:pl-3.5">
        {/* Ticks every item in the lesson, to move them all at once. */}
        <label
          className={clsx(
            "-mr-1 flex size-9 shrink-0 items-center justify-center mt-0.5 rounded-control",
            items.length > 0 ? "cursor-pointer hover:bg-sunken" : "opacity-40",
          )}
        >
          <input
            type="checkbox"
            checked={all}
            disabled={items.length === 0}
            ref={(box) => {
              if (box) box.indeterminate = ticked > 0 && !all;
            }}
            onChange={() => setMany(items.map((item) => item.id), !all)}
            aria-label={`Select everything in ${lesson.title}`}
            className="size-[1.125rem] cursor-pointer accent-primary disabled:cursor-default"
          />
        </label>
        <span className="flex size-10 shrink-0 items-center justify-center rounded-control bg-done-soft text-done">
          <FolderOpen className="size-5" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <h3 dir="auto" className="truncate text-left font-bold">
            {lesson.title}
          </h3>
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-ink-2">
            <span className="tabular-nums">
              {items.length > 0 ? `Lesson · ${files} · ${lesson.dateLabel}` : `Lesson · ${lesson.dateLabel}`}
            </span>
            {hidden ? <Stamped tone="quiet">Hidden from {who}</Stamped> : null}
          </p>
          {lesson.description ? (
            <p dir="auto" className="mt-1.5 max-w-[65ch] text-left whitespace-pre-wrap">
              {lesson.description}
            </p>
          ) : null}
        </div>
        <Menu>
          <MenuTrigger
            render={
              <IconButton label={`More for ${lesson.title}`}>
                <MoreHorizontal className="size-5" aria-hidden="true" />
              </IconButton>
            }
          />
          <MenuContent>
            <MenuItem onClick={() => input.current?.click()}>
              <FilePlus aria-hidden="true" />
              Add files
            </MenuItem>
            <MenuItem onClick={() => setEditing(true)}>
              <Pencil aria-hidden="true" />
              Edit title and description
            </MenuItem>
            {items.length > 0 ? (
              <MenuItem
                onClick={() =>
                  startTransition(async () => {
                    const result = await setMaterialSetShared(lesson.id, hidden);
                    if (!result.ok) toast.error(result.error);
                    else toast.success(hidden ? `${lesson.title} is on ${who === "the group" ? "the group's students' pages" : "the student's page"}` : `${lesson.title} is hidden from ${who}`);
                  })
                }
              >
                {hidden ? <Eye aria-hidden="true" /> : <EyeOff aria-hidden="true" />}
                {hidden ? `Show to ${who}` : `Hide from ${who}`}
              </MenuItem>
            ) : null}
            <MenuSeparator />
            <MenuItem danger onClick={() => setDeleting(true)}>
              <Trash2 aria-hidden="true" />
              Delete lesson
            </MenuItem>
          </MenuContent>
        </Menu>
        <input
          ref={input}
          type="file"
          multiple
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          aria-label={`Add files to ${lesson.title}`}
          onChange={(event) => {
            const chosen = Array.from(event.target.files ?? []);
            event.target.value = "";
            if (chosen.length > 0) void upload(chosen, lesson);
          }}
        />
      </div>

      {items.length > 0 ? (
        <ul aria-label={`In ${lesson.title}`} className="mr-3 mb-3 ml-4 rounded-control border border-line bg-surface sm:mr-5 sm:ml-[6.875rem]">
          {items.map((item) => (
            <MaterialRow key={item.id} item={item} owner={owner} lessons={lessons} nested />
          ))}
        </ul>
      ) : (
        <p className="mr-4 mb-3 ml-4 rounded-control border border-dashed border-line-strong px-3 py-2.5 text-ink-2 sm:mr-5 sm:ml-[6.875rem]">
          No files yet. Drop them here, or use Add files in the menu.
        </p>
      )}

      <LessonDialog open={editing} owner={owner} lesson={lesson} onClose={() => setEditing(false)} upload={upload} />
      <ConfirmDialog
        open={deleting}
        onOpenChange={setDeleting}
        title={`Delete ${lesson.title}?`}
        confirmLabel={items.length > 0 ? `Delete lesson and ${files}` : "Delete lesson"}
        pending={pending}
        onConfirm={() =>
          startTransition(async () => {
            const result = await deleteMaterialSet(lesson.id);
            if (!result.ok) {
              toast.error(result.error);
              return;
            }
            setDeleting(false);
            toast.success("Lesson deleted");
          })
        }
      >
        <p>
          {items.length > 0
            ? `Its ${files} ${items.length === 1 ? "is" : "are"} deleted with it, for you and for ${who}. To keep a file, move it out of the lesson first. This can't be undone.`
            : "This can't be undone."}
        </p>
      </ConfirmDialog>
    </li>
  );
}

function MaterialRow({
  item,
  owner,
  lessons,
  nested,
}: {
  item: MaterialItem;
  owner: MaterialOwner;
  lessons: MaterialLesson[];
  /** Inside a lesson's box. */
  nested?: boolean;
}) {
  const who = audience(owner);
  const { selected, toggle } = useContext(SelectionContext);
  const ticked = selected.has(item.id);
  const [renaming, setRenaming] = useState(false);
  const [moving, setMoving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [pending, startTransition] = useTransition();
  const meta = [
    item.kind === "file" ? fileKind(item.fileName, item.mimeType) : item.kind === "link" ? "Link" : "Note",
    item.kind === "file" ? readableSize(item.sizeBytes) : null,
    item.dateLabel,
  ]
    .filter(Boolean)
    .join(" · ");

  const href = item.kind === "file" ? `/files/${item.id}` : item.kind === "link" ? item.url! : undefined;

  return (
    <li
      className={clsx(
        "border-b border-line transition-[background-color] duration-150 ease-out last:border-b-0",
        ticked && "bg-upcoming-soft/60",
      )}
    >
      <div className={clsx("flex items-center gap-3", nested ? "py-2.5 pr-3 pl-2" : "py-3 pr-4 pl-2.5 sm:pr-5 sm:pl-3.5")}>
        {/* A bigger target than the box itself, without moving anything else. */}
        <label className="-mr-1 flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-control hover:bg-sunken">
          <input
            type="checkbox"
            checked={ticked}
            onChange={() => toggle(item.id)}
            aria-label={`Select ${item.title}`}
            className="size-[1.125rem] cursor-pointer accent-primary"
          />
        </label>
        <KindIcon item={item} />
        <div className="min-w-0 flex-1">
          {href ? (
            <a href={href} target="_blank" rel="noreferrer" className="block truncate font-semibold hover:underline">
              {item.title}
            </a>
          ) : (
            <p className="truncate font-semibold">{item.title}</p>
          )}
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-ink-2">
            <span className="tabular-nums">{meta}</span>
            {item.fromFamily ? <Stamped tone="upcoming">From student</Stamped> : null}
            {!item.shared ? <Stamped tone="quiet">Hidden from {who}</Stamped> : null}
          </p>
        </div>
        <Menu>
          <MenuTrigger
            render={
              <IconButton label={`More for ${item.title}`}>
                <MoreHorizontal className="size-5" aria-hidden="true" />
              </IconButton>
            }
          />
          <MenuContent>
            {item.kind === "file" ? (
              <MenuLink href={`/files/${item.id}?download=1`}>
                <Download aria-hidden="true" />
                Download
              </MenuLink>
            ) : null}
            {item.kind === "link" ? (
              <MenuLink href={item.url!} target="_blank" rel="noreferrer">
                <ExternalLink aria-hidden="true" />
                Open link
              </MenuLink>
            ) : null}
            <MenuItem onClick={() => setRenaming(true)}>
              <Pencil aria-hidden="true" />
              Rename
            </MenuItem>
            <MenuItem onClick={() => setMoving(true)}>
              <FolderInput aria-hidden="true" />
              {item.setId ? "Move to another lesson" : "Add to a lesson"}
            </MenuItem>
            <MenuItem
              onClick={() =>
                startTransition(async () => {
                  const result = await setMaterialShared(item.id, !item.shared);
                  if (!result.ok) toast.error(result.error);
                  else
                    toast.success(
                      item.shared
                        ? `Hidden from ${who}`
                        : "groupId" in owner
                          ? "Now on the group's students' pages"
                          : "Now on the student's page",
                    );
                })
              }
            >
              {item.shared ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
              {item.shared ? `Hide from ${who}` : `Show to ${who}`}
            </MenuItem>
            <MenuSeparator />
            <MenuItem danger onClick={() => setDeleting(true)}>
              <Trash2 aria-hidden="true" />
              Delete
            </MenuItem>
          </MenuContent>
        </Menu>
      </div>
      {item.kind === "note" && item.body ? (
        <p
          className={clsx(
            "mb-3 rounded-control bg-ground px-3 py-2.5 whitespace-pre-wrap text-ink-2",
            nested ? "mx-3 sm:ml-[6.5rem]" : "mx-4 sm:mr-5 sm:ml-[6.875rem]",
          )}
        >
          {item.body}
        </p>
      ) : null}

      <RenameDialog open={renaming} onClose={() => setRenaming(false)} item={item} />
      <FileIntoLessonDialog
        open={moving}
        onClose={() => setMoving(false)}
        owner={owner}
        items={[item]}
        lessons={lessons}
      />
      <ConfirmDialog
        open={deleting}
        onOpenChange={setDeleting}
        title={`Delete "${item.title}"?`}
        confirmLabel="Delete"
        pending={pending}
        onConfirm={() =>
          startTransition(async () => {
            const result = await deleteMaterial(item.id);
            if (!result.ok) {
              toast.error(result.error);
              return;
            }
            setDeleting(false);
            toast.success("Deleted");
          })
        }
      >
        <p>It is removed for you and for {who}. This can't be undone.</p>
      </ConfirmDialog>
    </li>
  );
}

/**
 * Puts one item, or every ticked one, into a lesson: one already on the shelf, or a new one made
 * here with a title and a few words. Items already in a lesson can also be taken out.
 */
function FileIntoLessonDialog({
  open,
  onClose,
  onDone,
  owner,
  items,
  lessons,
}: {
  open: boolean;
  onClose: () => void;
  onDone?: () => void;
  owner: MaterialOwner;
  items: MaterialItem[];
  lessons: MaterialLesson[];
}) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const shared = items.length > 0 && items.every((item) => item.setId === items[0].setId) ? items[0].setId : null;
  const firstChoice = shared ?? lessons[0]?.id ?? "new";
  const [to, setTo] = useState(firstChoice);
  // Each time it opens, it starts from where the items are now.
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setTo(firstChoice);
      setError(null);
    }
  }
  const one = items.length === 1 ? items[0] : null;
  const id = one ? `file-${one.id}` : "file-selected";

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const ids = items.map((item) => item.id);
    setError(null);
    startTransition(async () => {
      let lesson = lessons.find((l) => l.id === to) ?? null;
      if (to === "new") {
        const input = { title: String(form.get("title") ?? ""), description: String(form.get("description") ?? "") };
        const made = await createMaterialSet(owner, input);
        if (!made.ok) return setError(made.error);
        lesson = { id: made.data.id, title: input.title.trim(), description: null, dateLabel: "", at: 0 };
      }
      const result = await moveMaterials(ids, lesson ? lesson.id : null);
      if (!result.ok) return setError(result.error);
      toast.success(
        lesson
          ? `${one ? "Added" : `Added ${ids.length} items`} to ${lesson.title}`
          : "Taken out of the lesson",
      );
      onDone?.();
      onClose();
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => !next && onClose()}
      title={one ? `Add ${one.title} to a lesson` : `Add ${items.length} items to a lesson`}
      description={
        "groupId" in owner
          ? "A lesson keeps its files together, under one title, on every group student's page."
          : "A lesson keeps its files together, under one title, on the student's page."
      }
    >
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <FormError message={error} />
        <Field label="Lesson" htmlFor={`${id}-lesson`}>
          <Select id={`${id}-lesson`} name="lesson" value={to} onChange={(event) => setTo(event.target.value)}>
            <option value="new">A new lesson</option>
            {lessons.length > 0 ? (
              <optgroup label="Lessons on this page">
                {lessons.map((lesson) => (
                  <option key={lesson.id} value={lesson.id}>
                    {lesson.title}
                  </option>
                ))}
              </optgroup>
            ) : null}
            {items.some((item) => item.setId) ? <option value="">Not in a lesson</option> : null}
          </Select>
        </Field>
        {to === "new" ? (
          <>
            <Field label="Title" htmlFor={`${id}-title`} hint="For example: Lesson 3, fractions.">
              <Input id={`${id}-title`} name="title" required maxLength={160} autoFocus autoComplete="off" />
            </Field>
            <Field
              label="Description"
              htmlFor={`${id}-description`}
              optional
              hint="A few words on what it covers, or what to do with it."
            >
              <Textarea id={`${id}-description`} name="description" rows={3} maxLength={1000} />
            </Field>
          </>
        ) : null}
        <DialogActions>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={pending}>
            {to === "" ? "Take out" : to === "new" ? "Make lesson" : "Add to lesson"}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}

/**
 * A new lesson: a title, a few words, and its files, which upload into it once the dialog closes.
 * With `lesson`, edits that lesson's title and description.
 */
function LessonDialog({
  open,
  owner,
  lesson,
  onClose,
  upload,
}: {
  open: boolean;
  owner: MaterialOwner;
  lesson?: MaterialLesson;
  onClose: () => void;
  upload: Upload;
}) {
  const picker = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const id = lesson ? `lesson-${lesson.id}` : "lesson-new";

  function close() {
    setError(null);
    setFiles([]);
    onClose();
  }

  function add(chosen: File[]) {
    setFiles((list) => {
      const seen = new Set(list.map((f) => `${f.name}:${f.size}`));
      return [...list, ...chosen.filter((f) => !seen.has(`${f.name}:${f.size}`))];
    });
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const input = { title: String(form.get("title") ?? ""), description: String(form.get("description") ?? "") };
    setError(null);
    startTransition(async () => {
      if (lesson) {
        const result = await updateMaterialSet(lesson.id, input);
        if (!result.ok) return setError(result.error);
        toast.success("Lesson saved");
        close();
        return;
      }
      const result = await createMaterialSet(owner, input);
      if (!result.ok) return setError(result.error);
      const chosen = files;
      close();
      if (chosen.length > 0) void upload(chosen, { id: result.data.id, title: input.title.trim() });
      else toast.success("Lesson added. Drop its files on it.");
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => !next && close()}
      title={lesson ? "Edit lesson" : "Upload a lesson"}
      description={
        lesson
          ? undefined
          : "groupId" in owner
            ? "Several files under one title, like a lesson's slides, worksheet and answers. Every student in the group sees them together on their page."
            : "Several files under one title, like a lesson's slides, worksheet and answers. The student sees them together on their page."
      }
    >
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <FormError message={error} />
        <Field label="Title" htmlFor={`${id}-title`} hint={lesson ? undefined : "For example: Lesson 3, fractions."}>
          <Input id={`${id}-title`} name="title" required maxLength={160} autoFocus autoComplete="off" defaultValue={lesson?.title} />
        </Field>
        <Field label="Description" htmlFor={`${id}-description`} optional hint="A few words on what it covers, or what to do with it.">
          <Textarea id={`${id}-description`} name="description" rows={3} maxLength={1000} defaultValue={lesson?.description ?? ""} />
        </Field>
        {lesson ? null : (
          <div
            className="flex flex-col gap-2"
            onDragOver={(event) => {
              if (event.dataTransfer.types.includes("Files")) event.preventDefault();
            }}
            onDrop={(event) => {
              if (!event.dataTransfer.types.includes("Files")) return;
              event.preventDefault();
              add(Array.from(event.dataTransfer.files));
            }}
          >
            <p className="text-meta font-semibold text-ink">Files</p>
            {files.length > 0 ? (
              <ul aria-label="Files to upload" className="rounded-control border border-line">
                {files.map((file) => (
                  <li key={`${file.name}:${file.size}`} className="flex items-center gap-3 border-b border-line py-1.5 pr-1.5 pl-3 last:border-b-0">
                    <FileText className="size-4 shrink-0 text-ink-2" aria-hidden="true" />
                    <span className="min-w-0 flex-1 truncate">{file.name}</span>
                    <span className="text-meta text-ink-3 tabular-nums">{readableSize(file.size)}</span>
                    <IconButton
                      label={`Remove ${file.name}`}
                      onClick={() => setFiles((list) => list.filter((f) => f !== file))}
                    >
                      <X className="size-4" aria-hidden="true" />
                    </IconButton>
                  </li>
                ))}
              </ul>
            ) : null}
            <button
              type="button"
              onClick={() => picker.current?.click()}
              className="flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-control border border-dashed border-line-strong px-3 py-3 text-ink-2 transition-[background-color,color] duration-150 ease-out hover:bg-sunken hover:text-ink"
            >
              <FilePlus className="size-4" aria-hidden="true" />
              {files.length > 0 ? "Choose more files" : "Choose files, or drop them here"}
            </button>
            <input
              ref={picker}
              type="file"
              multiple
              className="sr-only"
              tabIndex={-1}
              aria-label="Lesson files"
              onChange={(event) => {
                const chosen = Array.from(event.target.files ?? []);
                event.target.value = "";
                add(chosen);
              }}
            />
          </div>
        )}
        <DialogActions>
          <Button variant="secondary" onClick={close}>
            Cancel
          </Button>
          <Button type="submit" loading={pending}>
            {lesson
              ? "Save lesson"
              : files.length > 0
                ? `Upload ${files.length} ${files.length === 1 ? "file" : "files"}`
                : "Add lesson"}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}

function RenameDialog({ open, onClose, item }: { open: boolean; onClose: () => void; item: MaterialItem }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const title = String(new FormData(event.currentTarget).get("title") ?? "");
    setError(null);
    startTransition(async () => {
      const result = await renameMaterial(item.id, title);
      if (!result.ok) return setError(result.error);
      onClose();
    });
  }
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()} title="Rename">
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <FormError message={error} />
        <Field label="Name" htmlFor={`rename-${item.id}`}>
          <Input id={`rename-${item.id}`} name="title" required maxLength={160} defaultValue={item.title} autoFocus autoComplete="off" />
        </Field>
        <DialogActions>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={pending}>
            Save name
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}

function AddDialog({
  kind,
  owner,
  onClose,
}: {
  kind: "link" | "note" | null;
  owner: MaterialOwner;
  onClose: () => void;
}) {
  const [last, setLast] = useState<"link" | "note">("link");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  if (kind && kind !== last) setLast(kind);
  const shown = kind ?? last;

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    if ("groupId" in owner) form.set("groupId", owner.groupId);
    else form.set("studentId", owner.studentId);
    setError(null);
    startTransition(async () => {
      const result = shown === "link" ? await addLink(form) : await addNote(form);
      if (!result.ok) return setError(result.error);
      toast.success(shown === "link" ? "Link added" : "Note added");
      onClose();
    });
  }

  return (
    <Dialog
      open={kind !== null}
      onOpenChange={(next) => {
        if (!next) {
          setError(null);
          onClose();
        }
      }}
      title={shown === "link" ? "Add a link" : "Write a note"}
      description={
        "groupId" in owner
          ? "Every student in the group will see it on their page. You can hide it afterwards."
          : "The student will see it on their page. You can hide it afterwards."
      }
    >
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <FormError message={error} />
        {shown === "link" ? (
          <>
            <Field label="Link" htmlFor="mat-url">
              <Input id="mat-url" name="url" type="text" autoCapitalize="none" spellCheck={false} inputMode="url" required autoFocus autoComplete="off" placeholder="https://" />
            </Field>
            <Field label="Name" htmlFor="mat-title" optional hint="For example: Khan Academy, quadratics practice.">
              <Input id="mat-title" name="title" maxLength={160} autoComplete="off" />
            </Field>
          </>
        ) : (
          <>
            <Field label="Title" htmlFor="mat-title">
              <Input id="mat-title" name="title" required maxLength={160} autoFocus autoComplete="off" />
            </Field>
            <Field label="Note" htmlFor="mat-body">
              <Textarea id="mat-body" name="body" required rows={6} maxLength={8000} />
            </Field>
          </>
        )}
        <DialogActions>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={pending}>
            {shown === "link" ? "Add link" : "Add note"}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
