"use client";

import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useOptimistic,
  useState,
  type ReactNode,
} from "react";
import { Stamped, type StampLanding } from "@/components/ui/stamps";
import { LessonFormDialog } from "./lesson-form";
import { LogGroupLessonDialog } from "./log-group-lesson";
import { LogLessonDialog } from "./log-lesson";
import { PaymentDialog } from "./payment-form";
import { ShareDialog, type ShareRequest } from "./share-dialog";
import type { GroupLite, LessonLite, StudentLite, WorkspaceData } from "./types";

export type NewLessonPrefill = { studentId?: string; groupId?: string; day?: string; time?: string };
export type PaymentPrefill = {
  studentId?: string;
  kind?: "payment" | "charge";
  amountCents?: number;
};

type WorkspaceContext = WorkspaceData & {
  studentById: (id: string) => StudentLite | undefined;
  groupById: (id: string) => GroupLite | undefined;
  newLesson: (prefill?: NewLessonPrefill) => void;
  editLesson: (lesson: LessonLite) => void;
  logLesson: (lesson: LessonLite, outcome?: "completed" | "missed" | "cancelled") => void;
  recordPayment: (prefill?: PaymentPrefill) => void;
  share: (request: ShareRequest) => void;
  /**
   * The one stamp the tutor just made lands, once. Says how the stamp for this lesson (or for
   * this student's balance) should land right now; nothing means it stays still.
   */
  landing: (kind: StampKind, id: string) => StampLanding | undefined;
  /** Call when a dialog has just logged a lesson or recorded a payment. */
  markLanded: (kind: StampKind, id: string) => void;
  /** Call inside the transition that marks a lesson done: its stamp lands while the server answers. */
  stampNow: (lessonId: string) => void;
};

/** A lesson's date block, or a student's "Paid up". */
type StampKind = "lesson" | "balance";

/** Longer than a dialog leaving plus the landing itself (about 350ms), then it is forgotten. */
const LANDING_WINDOW_MS = 1000;
const NOTHING_STAMPING: string[] = [];

const Context = createContext<WorkspaceContext | null>(null);

export function useWorkspace(): WorkspaceContext {
  const value = use(Context);
  if (!value) throw new Error("useWorkspace must be used inside <Workspace>");
  return value;
}

type Open =
  | { type: "new"; prefill: NewLessonPrefill }
  | { type: "edit"; lesson: LessonLite }
  | { type: "log"; lesson: LessonLite; outcome?: "completed" | "missed" | "cancelled" }
  | { type: "payment"; prefill: PaymentPrefill }
  | { type: "share"; request: ShareRequest }
  | null;

/**
 * Holds the dialogs every tutor page can open, so a lesson can be added, logged or billed from
 * wherever the tutor happens to be.
 */
export function Workspace({ data, children }: { data: WorkspaceData; children: ReactNode }) {
  const [open, setOpen] = useState<Open>(null);
  // Keep the last dialog's content mounted while it animates out.
  const [last, setLast] = useState<Open>(null);
  const [landed, setLanded] = useState<{ kind: StampKind; id: string } | null>(null);
  const [stamping, stampNow] = useOptimistic(NOTHING_STAMPING, (ids, id: string) => [...ids, id]);

  const show = useCallback((next: Exclude<Open, null>) => {
    setLast(next);
    setOpen(next);
  }, []);
  const close = useCallback(() => setOpen(null), []);
  const markLanded = useCallback((kind: StampKind, id: string) => setLanded({ kind, id }), []);

  // A landing happens once. Forget it when it has played, so a stamp that is hidden and shown
  // again (another tab of the student page, say) does not land a second time.
  useEffect(() => {
    if (!landed) return;
    const timer = window.setTimeout(() => setLanded(null), LANDING_WINDOW_MS);
    return () => window.clearTimeout(timer);
  }, [landed]);

  const value = useMemo<WorkspaceContext>(() => {
    const byId = new Map(data.students.map((s) => [s.id, s]));
    const groupsById = new Map(data.groups.map((g) => [g.id, g]));
    return {
      ...data,
      studentById: (id) => byId.get(id),
      groupById: (id) => groupsById.get(id),
      newLesson: (prefill = {}) => show({ type: "new", prefill }),
      editLesson: (lesson) => show({ type: "edit", lesson }),
      logLesson: (lesson, outcome) => show({ type: "log", lesson, outcome }),
      recordPayment: (prefill = {}) => show({ type: "payment", prefill }),
      share: (request) => show({ type: "share", request }),
      landing: (kind, id) =>
        kind === "lesson" && stamping.includes(id)
          ? "now"
          : landed?.kind === kind && landed.id === id
            ? "after-dialog"
            : undefined,
      markLanded,
      stampNow,
    };
  }, [data, show, landed, stamping, markLanded, stampNow]);

  const current = open ?? last;
  // A group lesson shown for the whole group is logged for everyone in one go.
  const logging = current?.type === "log" ? current : null;
  const groupLog = Boolean(logging?.lesson.members);

  return (
    <Context value={value}>
      {children}
      <LessonFormDialog
        open={open?.type === "new" || open?.type === "edit"}
        onClose={close}
        mode={current?.type === "edit" ? { lesson: current.lesson } : { prefill: current?.type === "new" ? current.prefill : {} }}
        instance={current?.type === "edit" ? current.lesson.id : current?.type === "new" ? JSON.stringify(current.prefill) : ""}
      />
      <LogLessonDialog
        open={open?.type === "log" && !groupLog}
        onClose={close}
        lesson={logging && !groupLog ? logging.lesson : null}
        outcome={logging && !groupLog ? logging.outcome : undefined}
      />
      <LogGroupLessonDialog
        open={open?.type === "log" && groupLog}
        onClose={close}
        lesson={logging && groupLog ? logging.lesson : null}
        outcome={logging && groupLog && logging.outcome !== "missed" ? logging.outcome : undefined}
      />
      <PaymentDialog
        open={open?.type === "payment"}
        onClose={close}
        prefill={current?.type === "payment" ? current.prefill : {}}
      />
      <ShareDialog
        open={open?.type === "share"}
        onClose={close}
        request={current?.type === "share" ? current.request : null}
      />
    </Context>
  );
}

/** "Paid up" in the done ink. It lands once, when a payment has just cleared this student's balance. */
export function PaidUpStamp({ studentId }: { studentId: string }) {
  const ws = useWorkspace();
  return (
    <Stamped tone="done" land={ws.landing("balance", studentId)}>
      Paid up
    </Stamped>
  );
}
