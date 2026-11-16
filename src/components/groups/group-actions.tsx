"use client";

import { MoreHorizontal, Send, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button, IconButton } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from "@/components/ui/menu";
import type { LessonLite } from "@/components/workspace/types";
import { useWorkspace } from "@/components/workspace/workspace";
import { deleteGroup } from "@/lib/actions/groups";
import { groupLessonMessage } from "@/lib/share";

/** One message for the group's own chat: the next lesson and its link. */
function useMessageGroup(groupName: string, next: LessonLite | null) {
  const ws = useWorkspace();
  return () =>
    ws.share({
      title: "Send the lesson link",
      subject: next ? `${groupName} on ${next.dateLabel}` : groupName,
      to: "group",
      text: next
        ? groupLessonMessage({
            groupName,
            tutorName: ws.tutorName,
            dateLabel: next.dateLabel,
            time: next.time,
            topic: next.topic,
            meetingUrl: next.meetingUrl,
          })
        : `Hi everyone,\n\nThe Join button for our ${groupName} lessons is on your own lesson page.\n\n${ws.tutorName}`,
    });
}

export function MessageGroupButton({ groupName, next }: { groupName: string; next: LessonLite | null }) {
  const message = useMessageGroup(groupName, next);
  return (
    <Button variant="secondary" icon={<Send className="size-4" aria-hidden="true" />} onClick={message}>
      Message the group
    </Button>
  );
}

export function GroupMenu({
  groupId,
  groupName,
  next,
  upcomingCount,
}: {
  groupId: string;
  groupName: string;
  next: LessonLite | null;
  upcomingCount: number;
}) {
  const message = useMessageGroup(groupName, next);
  const [confirming, setConfirming] = useState(false);
  const [pending, startTransition] = useTransition();

  return (
    <>
      <Menu>
        <MenuTrigger
          render={
            <IconButton label={`More for ${groupName}`} className="border border-line-strong bg-surface">
              <MoreHorizontal className="size-5" aria-hidden="true" />
            </IconButton>
          }
        />
        <MenuContent>
          <MenuItem onClick={message}>
            <Send aria-hidden="true" />
            Message the group
          </MenuItem>
          <MenuSeparator />
          <MenuItem danger onClick={() => setConfirming(true)}>
            <Trash2 aria-hidden="true" />
            Delete group
          </MenuItem>
        </MenuContent>
      </Menu>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={`Delete ${groupName}?`}
        confirmLabel="Delete group"
        pending={pending}
        onConfirm={() =>
          startTransition(async () => {
            const result = await deleteGroup(groupId);
            if (!result.ok) toast.error(result.error);
          })
        }
      >
        <p>
          {upcomingCount > 0
            ? `Its ${upcomingCount} ${upcomingCount === 1 ? "lesson" : "lessons"} still to come ${upcomingCount === 1 ? "is" : "are"} removed from every student's page. `
            : ""}
          The group's materials are deleted with it. Lessons already given stay on each student's record
          and bill. The students themselves are not deleted.
        </p>
      </ConfirmDialog>
    </>
  );
}
