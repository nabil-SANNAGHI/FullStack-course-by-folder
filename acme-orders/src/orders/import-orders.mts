// file: acme-orders/src/orders/import-orders.mts
// The nightly supplier import: pulls the feed one page at a time, turns each supplier
// row into a placed Order and saves at most `concurrency` orders at once.
import { parseMoney } from "../domain/money.mts";
import { mapWithLimit } from "../lib/concurrency.mts";
import { Order } from "./order.mts";
import type { FeedPage, SupplierFeed, SupplierOrder } from "./supplier-feed.mts";

// Lazy: the next page is fetched only when the consumer pulls past the last row.
export async function* supplierOrders(
  feed: SupplierFeed,
): AsyncGenerator<SupplierOrder, void, undefined> {
  let cursor: string | undefined = undefined; // undefined asks for the first page
  do {
    const page: FeedPage = await feed.fetchPage(cursor);
    yield* page.orders;
    cursor = page.nextCursor;
  } while (cursor !== undefined);
}

// Synchronous; Order and parseMoney throw for a bad currency, quantity or price, and
// place() for an order without lines.
export function toOrder(row: SupplierOrder, id: string): Order {
  const order = new Order(id, row.tenantId, row.currency);
  for (const line of row.lines) {
    order.addLine({
      sku: line.sku,
      quantity: line.quantity,
      unitPriceMinor: parseMoney(line.unitPrice, row.currency).amountMinor,
    });
  }
  order.place();
  return order;
}

// Dependencies passed in at the edge (Section 1.2.8): tests pass fakes.
export interface ImportOptions {
  readonly concurrency: number; // at most this many saves in flight
  readonly nextId: (tenantId: string) => string; // createTenantOrderNumbers (1.1.8)
  readonly save: (order: Order) => Promise<void>; // the real store is Part 06's
}

export function importOrders(
  feed: SupplierFeed,
  options: ImportOptions,
): Promise<Order[]> {
  return mapWithLimit(supplierOrders(feed), options.concurrency, async (row) => {
    // The id is taken before the first await, so numbers follow feed order however
    // the saves interleave (Section 1.6.7).
    const order = toOrder(row, options.nextId(row.tenantId));
    await options.save(order);
    return order;
  });
}
