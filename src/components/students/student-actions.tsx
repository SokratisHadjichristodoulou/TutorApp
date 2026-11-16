"use client";

import { Archive, ArchiveRestore, MoreHorizontal, Pencil, RefreshCw, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button, IconButton } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from "@/components/ui/menu";
import { deleteStudent, rotateParentLink, rotateStudentLink, setStudentArchived } from "@/lib/actions/students";
import { StudentDialog, type StudentFormValues, type TutorDefaults } from "./student-form";

export function EditStudentButton({
  student,
  defaults,
  variant = "button",
  children = "Edit details",
}: {
  student: StudentFormValues;
  defaults: TutorDefaults;
  /** "link" sits inside a sentence, as underlined text. */
  variant?: "button" | "link";
  children?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      {variant === "link" ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="font-semibold text-ink underline pointer-coarse:relative pointer-coarse:after:absolute pointer-coarse:after:-inset-3"
        >
          {children}
        </button>
      ) : (
        <Button variant="secondary" icon={<Pencil className="size-4" aria-hidden="true" />} onClick={() => setOpen(true)}>
          {children}
        </Button>
      )}
      <StudentDialog open={open} onOpenChange={setOpen} student={student} defaults={defaults} />
    </>
  );
}

export function StudentMenu({
  student,
  defaults,
  archived,
  siblingNames,
}: {
  student: StudentFormValues;
  defaults: TutorDefaults;
  archived: boolean;
  /** Other students on the same parent page. */
  siblingNames: string[];
}) {
  const [editing, setEditing] = useState(false);
  const [confirm, setConfirm] = useState<"delete" | "rotate-student" | "rotate-parent" | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <>
      <Menu>
        <MenuTrigger
          render={
            <IconButton label={`More for ${student.name}`} className="border border-line-strong bg-surface">
              <MoreHorizontal className="size-5" aria-hidden="true" />
            </IconButton>
          }
        />
        <MenuContent>
          <MenuItem onClick={() => setEditing(true)}>
            <Pencil aria-hidden="true" />
            Edit details
          </MenuItem>
          <MenuItem onClick={() => setConfirm("rotate-student")}>
            <RefreshCw aria-hidden="true" />
            New link for the student
          </MenuItem>
          {student.parentId ? (
            <MenuItem onClick={() => setConfirm("rotate-parent")}>
              <RefreshCw aria-hidden="true" />
              New link for the parent
            </MenuItem>
          ) : null}
          <MenuItem
            onClick={() =>
              startTransition(async () => {
                const result = await setStudentArchived(student.id, !archived);
                if (!result.ok) toast.error(result.error);
                else toast.success(archived ? "Student restored" : "Student archived");
              })
            }
          >
            {archived ? <ArchiveRestore aria-hidden="true" /> : <Archive aria-hidden="true" />}
            {archived ? "Restore from archive" : "Archive"}
          </MenuItem>
          <MenuSeparator />
          <MenuItem danger onClick={() => setConfirm("delete")}>
            <Trash2 aria-hidden="true" />
            Delete student
          </MenuItem>
        </MenuContent>
      </Menu>

      <StudentDialog open={editing} onOpenChange={setEditing} student={student} defaults={defaults} />

      <ConfirmDialog
        open={confirm === "rotate-student"}
        onOpenChange={(open) => !open && setConfirm(null)}
        title="Make a new link for the student?"
        confirmLabel="Make a new link"
        pending={pending}
        onConfirm={() =>
          startTransition(async () => {
            const result = await rotateStudentLink(student.id);
            if (!result.ok) {
              toast.error(result.error);
              return;
            }
            setConfirm(null);
            toast.success(`New link ready. Send it to ${student.name}.`);
          })
        }
      >
        <p>
          The link {student.name} has now stops working straight away. Use this if it was shared
          with someone who shouldn't have it. The parent's link stays as it is.
        </p>
      </ConfirmDialog>

      <ConfirmDialog
        open={confirm === "rotate-parent"}
        onOpenChange={(open) => !open && setConfirm(null)}
        title="Make a new link for the parent?"
        confirmLabel="Make a new link"
        pending={pending}
        onConfirm={() =>
          startTransition(async () => {
            if (!student.parentId) return;
            const result = await rotateParentLink(student.parentId);
            if (!result.ok) {
              toast.error(result.error);
              return;
            }
            setConfirm(null);
            toast.success("New link ready. Send it to the parent.");
          })
        }
      >
        <p>
          The link the parent has now stops working straight away
          {siblingNames.length > 0 ? `, for ${[student.name, ...siblingNames].join(" and ")} alike` : ""}. Use
          this if it was shared with someone who shouldn't have it.
        </p>
      </ConfirmDialog>

      <ConfirmDialog
        open={confirm === "delete"}
        onOpenChange={(open) => !open && setConfirm(null)}
        title={`Delete ${student.name}?`}
        confirmLabel="Delete everything"
        pending={pending}
        onConfirm={() =>
          startTransition(async () => {
            const result = await deleteStudent(student.id);
            if (result && !result.ok) toast.error(result.error);
          })
        }
      >
        <p>
          This removes every lesson, file and payment for {student.name}, and their page.
          It can't be undone. To keep the history, archive them instead.
        </p>
      </ConfirmDialog>
    </>
  );
}
