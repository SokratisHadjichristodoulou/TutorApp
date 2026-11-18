/**
 * The materials shelf, filed into lessons: each lesson (a material_sets row) is one entry holding
 * its files, and everything else stands on its own. Shared by the tutor's panel and the student's
 * page, so both put things in the same order.
 */

export type ShelfEntry<T, S> =
  | { kind: "lesson"; lesson: S; items: T[]; at: number; newest: T | null }
  | { kind: "item"; item: T; at: number };

const byName = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });

/**
 * Newest first. A lesson sits where its newest file does (or where it was made, if that is
 * later), and lists its files by name, so "Part 2" follows "Part 1" and "page 10" follows
 * "page 9". An item whose lesson is not in `lessons` stands on its own.
 */
export function fileIntoLessons<
  T extends { setId: string | null; at: number; title: string },
  S extends { id: string; at: number },
>(items: T[], lessons: S[]): ShelfEntry<T, S>[] {
  const byId = new Map<string, { kind: "lesson"; lesson: S; items: T[]; at: number; newest: T | null }>();
  for (const lesson of lessons) byId.set(lesson.id, { kind: "lesson", lesson, items: [], at: lesson.at, newest: null });

  const entries: ShelfEntry<T, S>[] = [...byId.values()];
  for (const item of items) {
    const lesson = item.setId ? byId.get(item.setId) : undefined;
    if (!lesson) {
      entries.push({ kind: "item", item, at: item.at });
      continue;
    }
    lesson.items.push(item);
    if (!lesson.newest || item.at > lesson.newest.at) lesson.newest = item;
    lesson.at = Math.max(lesson.at, item.at);
  }
  for (const lesson of byId.values()) lesson.items.sort((a, b) => byName.compare(a.title, b.title));
  // Stable: equal times keep the order they came in.
  return entries.sort((a, b) => b.at - a.at);
}
