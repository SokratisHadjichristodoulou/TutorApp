"use client";

import { Archive, ArchiveRestore, ExternalLink, MoreHorizontal, Pencil, RefreshCw, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button, IconButton } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Menu, MenuContent, MenuItem, MenuLink, MenuSeparator, MenuTrigger } from "@/components/ui/menu";
import { deleteStudent, rotatePortalLink, setStudentArchived } from "@/lib/actions/students";
import { StudentDialog, type StudentFormValues, type TutorDefaults } from "./student-form";

export function EditStudentButton({
  student,
  defaults,
}: {
  student: StudentFormValues;
  defaults: TutorDefaults;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="secondary" icon={<Pencil className="size-4" aria-hidden="true" />} onClick={() => setOpen(true)}>
        Edit details
      </Button>
      <StudentDialog open={open} onOpenChange={setOpen} student={student} defaults={defaults} />
    </>
  );
}

export function StudentMenu({
  student,
  defaults,
  archived,
  portalUrl,
}: {
  student: StudentFormValues;
  defaults: TutorDefaults;
  archived: boolean;
  portalUrl: string;
}) {
  const [editing, setEditing] = useState(false);
  const [confirm, setConfirm] = useState<"delete" | "rotate" | null>(null);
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
          <MenuLink href={portalUrl} target="_blank" rel="noreferrer">
            <ExternalLink aria-hidden="true" />
            Open the family page
          </MenuLink>
          <MenuItem onClick={() => setConfirm("rotate")}>
            <RefreshCw aria-hidden="true" />
            Make a new family link
          </MenuItem>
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
        open={confirm === "rotate"}
        onOpenChange={(open) => !open && setConfirm(null)}
        title="Make a new family link?"
        confirmLabel="Make a new link"
        pending={pending}
        onConfirm={() =>
          startTransition(async () => {
            const result = await rotatePortalLink(student.id);
            if (!result.ok) {
              toast.error(result.error);
              return;
            }
            setConfirm(null);
            toast.success("New link ready. Send it to the family.");
          })
        }
      >
        <p>
          The link the family has now stops working straight away. Use this if it was shared with
          someone who shouldn't have it.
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
          This removes every lesson, file and payment for {student.name}, and their family page.
          It can't be undone. To keep the history, archive them instead.
        </p>
      </ConfirmDialog>
    </>
  );
}
