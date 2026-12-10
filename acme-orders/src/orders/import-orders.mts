// file: acme-orders/src/orders/import-orders.mts
// The nightly supplier import: pulls the feed one page at a time (retrying a page
// that failed for now), turns each supplier row into a placed Order and saves at
// most `concurrency` orders at once. The first failure stops the rest.
import { sku, tenantId } from "../domain/ids.mts";
import type { OrderId, TenantId } from "../domain/ids.mts";
import { parseMoney } from "../domain/money.mts";
import { mapWithLimit } from "#lib/concurrency.mts";
import { AppError, ValidationError, errorMessage } from "#lib/errors.mts";
import type { KeyedLock } from "#lib/lock.mts";
import { retry } from "#lib/retry.mts";
import type { RetryOptions } from "#lib/retry.mts";
import { Order } from "./order.mts";
import { parseSupplierOrder } from "./order-input.mts";
import type { SupplierOrder } from "./order-input.mts";
import type { FeedPage, SupplierFeed } from "./supplier-feed.mts";

const NO_RETRY: RetryOptions = { attempts: 1, baseDelayMs: 0, maxDelayMs: 0 };

// Lazy: the next page is fetched only when the consumer pulls past the last row. Each
// row is `unknown` until parseSupplierOrder has checked it (Section 1.12.9); a bad row
// throws its ValidationError, which stops the import as any first failure does.
export async function* supplierOrders(
  feed: SupplierFeed,
  retryOptions: RetryOptions = NO_RETRY,
): AsyncGenerator<SupplierOrder, void, undefined> {
  let cursor: string | undefined = undefined; // undefined asks for the first page
  do {
    const from = cursor; // a const per page: the closure keeps this page's cursor
    const page: FeedPage = await retry(() => feed.fetchPage(from), retryOptions);
    for (const raw of page.orders) {
      const row = parseSupplierOrder(raw);
      if (!row.ok) throw row.error;
      yield row.value;
    }
    cursor = page.nextCursor;
  } while (cursor !== undefined);
}

// Order and parseMoney throw built-in errors (Section 1.3.8). At this boundary they
// become a coded ValidationError that keeps the original as its cause. This is also
// where the supplier's plain strings become branded ids (Section 1.10.9).
export function toOrder(row: SupplierOrder, id: OrderId): Order {
  try {
    const order = new Order(id, tenantId(row.tenantId), row.currency);
    for (const line of row.lines) {
      order.addLine({
        sku: sku(line.sku),
        quantity: line.quantity,
        unitPriceMinor: parseMoney(line.unitPrice, row.currency).amountMinor,
      });
    }
    order.place();
    return order;
  } catch (error: unknown) {
    throw new ValidationError(`supplier row ${row.ref} is invalid`, { cause: error });
  }
}

// The partial-failure report: the orders saved before the stop, and the first
// failure as the cause.
export class ImportError extends AppError<"IMPORT_STOPPED"> {
  name = "ImportError";
  readonly saved: readonly Order[];

  constructor(message: string, cause: unknown, saved: readonly Order[]) {
    super("IMPORT_STOPPED", message, { cause });
    this.saved = saved;
  }
}

// Dependencies passed in at the edge (Section 1.2.8): tests pass fakes.
export interface ImportOptions {
  readonly concurrency: number; // at most this many saves in flight
  readonly nextId: (tenantId: TenantId) => OrderId; // createTenantOrderNumbers (1.1.8)
  // The signal aborts when the import stops; a store passes it on (Part 06).
  readonly save: (order: Order, signal: AbortSignal) => Promise<void>;
  readonly signal?: AbortSignal | undefined; // the caller's way to cancel
  readonly retry?: RetryOptions; // for page fetches; saves are never retried
}

export async function importOrders(
  feed: SupplierFeed,
  options: ImportOptions,
): Promise<Order[]> {
  const stop = new AbortController(); // ours: the first failure aborts it
  const signal = AbortSignal.any(
    options.signal === undefined ? [stop.signal] : [stop.signal, options.signal],
  );
  const pages = supplierOrders(feed, { ...(options.retry ?? NO_RETRY), signal });
  const saved: Order[] = [];
  try {
    return await mapWithLimit(pages, options.concurrency, async (row) => {
      try {
        // the id is taken before the first await (Section 1.6.7)
        const order = toOrder(row, options.nextId(tenantId(row.tenantId)));
        try {
          await options.save(order, signal);
        } catch (error: unknown) {
          if (signal.aborted) throw error; // stopped on purpose: pass it on
          throw new AppError("SAVE_FAILED", `could not save ${order.id}`, {
            cause: error,
          });
        }
        saved.push(order);
        return order;
      } catch (error: unknown) {
        stop.abort(error); // the first call wins; saves in flight and fetches stop
        throw error;
      }
    });
  } catch (error: unknown) {
    const message = `import stopped (${saved.length} saved): ${errorMessage(error)}`;
    throw new ImportError(message, error, [...saved]);
  }
}

// One import per supplier at a time: a second run for the same supplier waits.
export async function importFromSupplier(
  supplierId: string,
  feed: SupplierFeed,
  locks: KeyedLock,
  options: ImportOptions,
): Promise<Order[]> {
  await using _lease = await locks.acquire(supplierId, options.signal); // _: never read
  return await importOrders(feed, options); // await: release after the import ends
}
