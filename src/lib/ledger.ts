import type { Lesson, Transaction } from "@/lib/db/schema";

export type ChargeState = "paid" | "part" | "due";

export type LedgerLine =
  | {
      type: "lesson";
      id: string;
      at: Date;
      amountCents: number;
      paidCents: number;
      state: ChargeState;
      lesson: LedgerLesson;
    }
  | {
      type: "charge";
      id: string;
      at: Date;
      amountCents: number;
      paidCents: number;
      state: ChargeState;
      note: string | null;
      /** YYYY-MM-01 when this is a monthly fee. */
      period: string | null;
    }
  | {
      type: "payment";
      id: string;
      at: Date;
      amountCents: number;
      method: string | null;
      note: string | null;
    };

export type LedgerLesson = Pick<
  Lesson,
  "id" | "startsAt" | "minutes" | "status" | "priceCents" | "charged" | "topic"
>;

export type Ledger = {
  lines: LedgerLine[];
  chargedCents: number;
  paidCents: number;
  /** Positive: the parent owes this. Negative: they are in credit. */
  balanceCents: number;
  /** How many charged lessons are not fully paid. */
  unpaidLessons: number;
  /** How many monthly fees are not fully paid. */
  unpaidMonths: number;
  lessonState: Map<string, ChargeState>;
};

export function isBilled(lesson: Pick<Lesson, "charged" | "status" | "priceCents">): boolean {
  return lesson.charged && lesson.status !== "scheduled" && lesson.priceCents > 0;
}

/**
 * One running account per student. Lessons that count and extra charges add to it; payments
 * reduce it and settle the oldest charges first, which is what tells us which lessons are paid.
 */
export function buildLedger(
  lessons: LedgerLesson[],
  transactions: (Omit<Transaction, "period"> & { period?: string | null })[],
): Ledger {
  const charges: Extract<LedgerLine, { type: "lesson" | "charge" }>[] = [];

  for (const lesson of lessons) {
    if (!isBilled(lesson)) continue;
    charges.push({
      type: "lesson",
      id: lesson.id,
      at: lesson.startsAt,
      amountCents: lesson.priceCents,
      paidCents: 0,
      state: "due",
      lesson,
    });
  }

  const payments: Extract<LedgerLine, { type: "payment" }>[] = [];
  for (const tx of transactions) {
    const at = new Date(`${tx.occurredOn}T12:00:00Z`);
    if (tx.kind === "charge") {
      charges.push({
        type: "charge",
        id: tx.id,
        at,
        amountCents: tx.amountCents,
        paidCents: 0,
        state: "due",
        note: tx.note,
        period: tx.period ?? null,
      });
    } else {
      payments.push({
        type: "payment",
        id: tx.id,
        at,
        amountCents: tx.amountCents,
        method: tx.method,
        note: tx.note,
      });
    }
  }

  charges.sort((a, b) => a.at.getTime() - b.at.getTime());

  const paidCents = payments.reduce((sum, p) => sum + p.amountCents, 0);
  let pool = paidCents;
  let chargedCents = 0;
  let unpaidLessons = 0;
  let unpaidMonths = 0;
  const lessonState = new Map<string, ChargeState>();

  for (const charge of charges) {
    chargedCents += charge.amountCents;
    const paid = Math.min(pool, charge.amountCents);
    pool -= paid;
    charge.paidCents = paid;
    charge.state = paid >= charge.amountCents ? "paid" : paid > 0 ? "part" : "due";
    if (charge.type === "lesson") {
      lessonState.set(charge.id, charge.state);
      if (charge.state !== "paid") unpaidLessons += 1;
    } else if (charge.period && charge.state !== "paid") {
      unpaidMonths += 1;
    }
  }

  const lines: LedgerLine[] = [...charges, ...payments].sort(
    (a, b) => b.at.getTime() - a.at.getTime(),
  );

  return {
    lines,
    chargedCents,
    paidCents,
    balanceCents: chargedCents - paidCents,
    unpaidLessons,
    unpaidMonths,
    lessonState,
  };
}
