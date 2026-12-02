// file: acme-orders/src/lib/concurrency.mts
// Calls worker on every item of an async source with at most `limit` calls in flight
// and returns the results in input order. It works on supplier orders only until
// Chapter 1.11 makes it work for any item type and drops these imports.
import type { Order } from "../orders/order.mts";
import type { SupplierOrder } from "../orders/supplier-feed.mts";

export async function mapWithLimit(
  source: AsyncIterable<SupplierOrder>,
  limit: number,
  worker: (item: SupplierOrder) => Promise<Order>,
): Promise<Order[]> {
  // An async function: this throw rejects the returned promise, it never throws at
  // the call, and the source is never pulled.
  if (!Number.isSafeInteger(limit) || limit < 1) {
    throw new RangeError(`limit must be an integer of at least 1, got ${limit}`);
  }
  const results: Order[] = [];
  const inFlight = new Set<Promise<void>>(); // one promise per running call
  let failed = false;
  let firstError: unknown;
  let index = 0;

  for await (const item of source) {
    if (failed) break; // stop pulling; break closes the source (Section 1.6.6)
    const position = index;
    index += 1;
    // Promise.try (Section 1.6.5): a worker that throws synchronously still gives a
    // rejected promise. Both then callbacks handle the outcome, so `task` never
    // rejects: no rejection can sit unhandled while it waits in the set. The
    // callbacks run later, after `task` is assigned.
    const task: Promise<void> = Promise.try(worker, item).then(
      (result) => {
        results[position] = result; // by index, so input order survives
        inFlight.delete(task);
      },
      (reason: unknown) => {
        if (!failed) firstError = reason; // keep the first failure only
        failed = true;
        inFlight.delete(task);
      },
    );
    inFlight.add(task);
    if (inFlight.size >= limit) await Promise.race(inFlight); // wait for a free slot
  }
  await Promise.all(inFlight); // the calls still running; none of them rejects
  if (failed) throw firstError; // fail fast: the first error, after the others end
  return results;
}
