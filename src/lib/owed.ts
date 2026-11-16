import type { Ledger } from "@/lib/ledger";

/** Everything one parent owes: brothers and sisters are billed together. */
export type OwedGroup<S> = {
  /** The parent's id, or the student's when no parent is linked. */
  key: string;
  parentId: string | null;
  rows: { student: S; ledger: Ledger }[];
  balanceCents: number;
  unpaidLessons: number;
  unpaidMonths: number;
};

/** Students who owe, grouped by parent, the largest amount first. */
export function owedByParent<S extends { id: string; parentId: string | null }>(
  students: S[],
  ledgers: Map<string, Ledger>,
): OwedGroup<S>[] {
  const groups = new Map<string, OwedGroup<S>>();
  for (const student of students) {
    const ledger = ledgers.get(student.id);
    if (!ledger || ledger.balanceCents <= 0) continue;
    const key = student.parentId ?? student.id;
    const group = groups.get(key) ?? {
      key,
      parentId: student.parentId,
      rows: [],
      balanceCents: 0,
      unpaidLessons: 0,
      unpaidMonths: 0,
    };
    group.rows.push({ student, ledger });
    group.balanceCents += ledger.balanceCents;
    group.unpaidLessons += ledger.unpaidLessons;
    group.unpaidMonths += ledger.unpaidMonths;
    groups.set(key, group);
  }
  for (const group of groups.values()) {
    group.rows.sort((a, b) => b.ledger.balanceCents - a.ledger.balanceCents);
  }
  return [...groups.values()].sort((a, b) => b.balanceCents - a.balanceCents);
}
