// file: acme-orders/src/orders/supplier-feed.mts
// A simulated supplier API: it returns orders in pages, after fake network latency.
// The cursor says where the next page starts. Here it is an offset written as text;
// a real API's cursor is opaque text you pass back unread (API pagination: Chapter 7.2).

export interface SupplierLine {
  readonly sku: string;
  readonly quantity: number;
  readonly unitPrice: string; // decimal text such as "12.50" (parseMoney, Section 1.4.8)
}

export interface SupplierOrder {
  readonly ref: string; // the supplier's reference, not an Acme order number
  readonly tenantId: string;
  readonly currency: string;
  readonly lines: readonly SupplierLine[];
}

export interface FeedPage {
  readonly orders: readonly SupplierOrder[];
  readonly nextCursor: string | undefined; // undefined: this was the last page
}

export interface SupplierFeed {
  fetchPage(cursor: string | undefined): Promise<FeedPage>; // undefined: first page
  readonly requests: number; // pages requested so far
}

export interface FeedOptions {
  readonly pageSize: number;
  readonly latencyMs: number;
}

export function createSupplierFeed(
  orders: readonly SupplierOrder[],
  options: FeedOptions,
): SupplierFeed {
  let requests = 0;
  return {
    // an async method: an async function stored on the object, written as a method
    async fetchPage(cursor) {
      requests += 1;
      // the global setTimeout, so node:test's mock.timers replaces it in tests
      await new Promise<void>((resolve) => setTimeout(resolve, options.latencyMs));
      const start = cursor === undefined ? 0 : Number(cursor);
      const end = start + options.pageSize;
      return {
        orders: orders.slice(start, end),
        nextCursor: end < orders.length ? String(end) : undefined,
      };
    },
    get requests() {
      return requests;
    },
  };
}
