// file: acme-orders/src/orders/supplier-feed.mts
// A simulated supplier API: it returns orders in pages, after fake network latency.
// The cursor says where the next page starts. Here it is an offset written as text;
// a real API's cursor is opaque text you pass back unread (API pagination: Chapter 7.2).
// The rows are `unknown`: this is the trust boundary (Section 1.12.7). The types of a
// checked row are in order-input.mts, where the Zod schemas that check it live.
export type { SupplierLine, SupplierOrder } from "./order-input.mts";

export interface FeedPage {
  readonly orders: readonly unknown[]; // what the wire sent; unchecked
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
  orders: readonly unknown[],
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
