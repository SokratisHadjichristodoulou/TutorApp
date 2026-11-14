type Result<T> = { data: T; error: { message: string } | null };

/** Unwraps a Supabase result that must have data (a list, or `.single()`). Throws on a database error. */
export function must<T>(result: Result<T>): NonNullable<T> {
  if (result.error) throw new Error(result.error.message);
  if (result.data == null) throw new Error("The database returned nothing");
  return result.data as NonNullable<T>;
}

/** Unwraps a result that may legitimately be empty (`.maybeSingle()`). Throws on a database error. */
export function maybe<T>(result: Result<T>): T {
  if (result.error) throw new Error(result.error.message);
  return result.data;
}

/**
 * The API returns at most 1000 rows per request. This reads every page, for the few queries
 * that can grow past that (a tutor's whole lesson history).
 */
export async function selectAll<T>(
  page: (from: number, to: number) => PromiseLike<Result<T[] | null>>,
): Promise<T[]> {
  const size = 1000;
  const rows: T[] = [];
  for (let from = 0; ; from += size) {
    const batch = must(await page(from, from + size - 1));
    rows.push(...batch);
    if (batch.length < size) return rows;
  }
}
