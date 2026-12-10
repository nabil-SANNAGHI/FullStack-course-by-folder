// file: examples/1.6/map-limited.mts
// Calls fn on every item with at most `limit` calls in flight (started, not yet
// settled) and returns the results in input order. Concrete types (strings in and
// out); Section 1.11.9 makes such a helper work for any type.
export async function mapLimited(
  items: readonly string[],
  limit: number,
  fn: (item: string) => Promise<string>,
): Promise<string[]> {
  if (!Number.isSafeInteger(limit) || limit < 1) {
    throw new RangeError(`limit must be a whole number of at least 1: ${limit}`);
  }
  const results: string[] = [];
  // entries(): one iterator of [index, item] pairs, shared by every worker; built-in
  // iterators are one-shot (Section 1.5.4), so no item is handed out twice
  const queue = items.entries();

  // A worker: a loop that takes the next item from the shared queue whenever it is free.
  async function worker(): Promise<void> {
    for (const [index, item] of queue) {
      results[index] = await fn(item); // stored by index, so input order survives
    }
  }

  const workers: Promise<void>[] = [];
  for (let w = 0; w < Math.min(limit, items.length); w += 1) workers.push(worker());
  await Promise.all(workers); // also handles a rejection from any worker
  return results;
}
