"use client";

import clsx from "clsx";
import {
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Image as ImageIcon,
  Link2,
  MoreHorizontal,
  Pencil,
  StickyNote,
  Trash2,
  Upload,
} from "lucide-react";
import { useRef, useState, useTransition, type DragEvent, type FormEvent } from "react";
import { toast } from "sonner";
import { Button, IconButton } from "@/components/ui/button";
import { ConfirmDialog, Dialog, DialogActions, FormError } from "@/components/ui/dialog";
import { Field, Input, Textarea } from "@/components/ui/field";
import { EmptyState } from "@/components/ui/layout";
import { Menu, MenuContent, MenuItem, MenuLink, MenuSeparator, MenuTrigger } from "@/components/ui/menu";
import { Stamped } from "@/components/ui/stamps";
import { MAX_UPLOAD_BYTES, fileKind, putWithProgress, readableSize } from "@/components/upload";
import {
  addLink,
  addNote,
  deleteMaterial,
  finishUpload,
  renameMaterial,
  setMaterialShared,
  startUpload,
} from "@/lib/actions/materials";
import type { MaterialOwner } from "@/lib/storage";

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
};

type Uploading = { key: string; name: string; progress: number };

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

/** A student's materials, or a group's, which every student in the group finds on their page. */
export function MaterialsPanel({ owner, items }: { owner: MaterialOwner; items: MaterialItem[] }) {
  const input = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState<Uploading[]>([]);
  const [dragging, setDragging] = useState(false);
  const [adding, setAdding] = useState<"link" | "note" | null>(null);

  async function upload(files: File[]) {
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
        });
        if (!finished.ok) throw new Error(finished.error);
        toast.success(`${file.name} added`);
      } catch (error) {
        toast.error(error instanceof Error && error.message ? `${file.name}: ${error.message}` : `${file.name} didn't upload. Try again.`);
      } finally {
        setUploading((list) => list.filter((u) => u.key !== key));
      }
    }
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    const files = Array.from(event.dataTransfer.files);
    if (files.length > 0) void upload(files);
  }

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
        <p className="ml-auto hidden text-meta text-ink-3 lg:block">or drop files anywhere here · 25 MB each</p>
      </div>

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

      {items.length === 0 && uploading.length === 0 ? (
        <EmptyState title="Nothing shared yet">
          {"groupId" in owner
            ? "Worksheets, past papers, links and notes you add here appear on the page of every student in the group, under the group."
            : "Worksheets, past papers, links and notes you add here appear on the student's page. They can send files back, like finished homework."}
        </EmptyState>
      ) : (
        <ul>
          {items.map((item) => (
            <MaterialRow key={item.id} item={item} owner={owner} />
          ))}
        </ul>
      )}

      <AddDialog kind={adding} owner={owner} onClose={() => setAdding(null)} />
    </div>
  );
}

function MaterialRow({ item, owner }: { item: MaterialItem; owner: MaterialOwner }) {
  const who = audience(owner);
  const [renaming, setRenaming] = useState(false);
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
    <li className="border-b border-line last:border-b-0">
      <div className="flex items-center gap-3 px-4 py-3 sm:px-5">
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
        <p className="mx-4 mb-3 rounded-control bg-ground px-3 py-2.5 whitespace-pre-wrap text-ink-2 sm:mr-5 sm:ml-[4.5rem]">
          {item.body}
        </p>
      ) : null}

      <RenameDialog open={renaming} onClose={() => setRenaming(false)} item={item} />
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
