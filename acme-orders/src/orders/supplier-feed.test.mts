// file: acme-orders/src/orders/supplier-feed.test.mts
import assert from "node:assert/strict";
import { afterEach, mock, test } from "node:test";
import { createSupplierFeed } from "./supplier-feed.mts";
import type { FeedPage, SupplierFeed, SupplierOrder } from "./supplier-feed.mts";

afterEach(() => mock.timers.reset()); // after every test: real timers back

const rows: SupplierOrder[] = ["S-1", "S-2", "S-3", "S-4", "S-5"].map((ref) => ({
  ref,
  tenantId: "acme",
  currency: "USD",
  lines: [{ sku: "MUG", quantity: 1, unitPrice: "12.50" }],
}));

// Starts a fetch, moves the fake clock past the latency, then waits for the page.
function fetchNow(feed: SupplierFeed, cursor: string | undefined): Promise<FeedPage> {
  const page = feed.fetchPage(cursor); // its setTimeout is registered by now
  mock.timers.tick(100);
  return page;
}

// True if the promise settles once queued microtasks have run (20 rounds is far more
// than fetchPage needs after its timer fires); false if it still waits for a timer.
async function settlesSoon(promise: Promise<unknown>): Promise<boolean> {
  let settled = false;
  const mark = (): void => {
    settled = true;
  };
  promise.then(mark, mark); // either outcome counts as settled
  for (let round = 0; round < 20; round += 1) await null;
  return settled;
}

test("pages of 2, 2 and 1 follow the cursor; every page is one request", async () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  const feed = createSupplierFeed(rows, { pageSize: 2, latencyMs: 100 });
  const sizes: number[] = [];
  const cursors: (string | undefined)[] = [];
  let cursor: string | undefined = undefined;
  do {
    const page: FeedPage = await fetchNow(feed, cursor);
    sizes.push(page.orders.length);
    cursors.push(page.nextCursor);
    cursor = page.nextCursor;
  } while (cursor !== undefined);
  assert.deepEqual(sizes, [2, 2, 1]);
  assert.deepEqual(cursors, ["2", "4", undefined]);
  assert.equal(feed.requests, 3);
});

test("a page arrives only after the latency has passed", async () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  const feed = createSupplierFeed(rows, { pageSize: 2, latencyMs: 100 });
  const page = feed.fetchPage(undefined);
  mock.timers.tick(99);
  assert.equal(await settlesSoon(page), false);
  mock.timers.tick(1);
  assert.equal(await settlesSoon(page), true);
});
