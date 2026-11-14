"use client";

import {
  createContext,
  use,
  useCallback,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { LessonFormDialog } from "./lesson-form";
import { LogLessonDialog } from "./log-lesson";
import { PaymentDialog } from "./payment-form";
import { ShareDialog, type ShareRequest } from "./share-dialog";
import type { LessonLite, StudentLite, WorkspaceData } from "./types";

export type NewLessonPrefill = { studentId?: string; day?: string; time?: string };
export type PaymentPrefill = {
  studentId?: string;
  kind?: "payment" | "charge";
  amountCents?: number;
};

type WorkspaceContext = WorkspaceData & {
  studentById: (id: string) => StudentLite | undefined;
  newLesson: (prefill?: NewLessonPrefill) => void;
  editLesson: (lesson: LessonLite) => void;
  logLesson: (lesson: LessonLite, outcome?: "completed" | "missed" | "cancelled") => void;
  recordPayment: (prefill?: PaymentPrefill) => void;
  share: (request: ShareRequest) => void;
  /** The lesson whose stamp should "land" after it was just logged. */
  landedLessonId: string | null;
  markLanded: (id: string) => void;
};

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
  const [landedLessonId, setLanded] = useState<string | null>(null);

  const show = useCallback((next: Exclude<Open, null>) => {
    setLast(next);
    setOpen(next);
  }, []);
  const close = useCallback(() => setOpen(null), []);

  const value = useMemo<WorkspaceContext>(() => {
    const byId = new Map(data.students.map((s) => [s.id, s]));
    return {
      ...data,
      studentById: (id) => byId.get(id),
      newLesson: (prefill = {}) => show({ type: "new", prefill }),
      editLesson: (lesson) => show({ type: "edit", lesson }),
      logLesson: (lesson, outcome) => show({ type: "log", lesson, outcome }),
      recordPayment: (prefill = {}) => show({ type: "payment", prefill }),
      share: (request) => show({ type: "share", request }),
      landedLessonId,
      markLanded: setLanded,
    };
  }, [data, show, landedLessonId]);

  const current = open ?? last;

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
        open={open?.type === "log"}
        onClose={close}
        lesson={current?.type === "log" ? current.lesson : null}
        outcome={current?.type === "log" ? current.outcome : undefined}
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
