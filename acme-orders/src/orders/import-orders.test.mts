// file: acme-orders/src/orders/import-orders.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { ZodError } from "zod";
import { AppError, ValidationError } from "../lib/errors.mts";
import { KeyedLock } from "../lib/lock.mts";
import {
  ImportError,
  importFromSupplier,
  importOrders,
  supplierOrders,
} from "./import-orders.mts";
import type { ImportOptions } from "./import-orders.mts";
import type { Order } from "./order.mts";
import { createTenantOrderNumbers } from "./order-number.mts";
import { createSupplierFeed } from "./supplier-feed.mts";
import type { SupplierFeed, SupplierOrder } from "./supplier-feed.mts";

const rows: SupplierOrder[] = ["S-1", "S-2", "S-3", "S-4", "S-5"].map((ref) => ({
  ref,
  tenantId: "acme",
  currency: "USD",
  lines: [{ sku: "MUG", quantity: 2, unitPrice: "12.50" }],
}));

// Latency 0: these tests are about order and counts, not time.
const newFeed = () => createSupplierFeed(rows, { pageSize: 2, latencyMs: 0 });

// A save that never finishes by itself: it rejects with the reason on abort.
function hangUntilAborted(signal: AbortSignal, onAbort: () => void): Promise<void> {
  return new Promise((_resolve, reject) => {
    signal.addEventListener(
      "abort",
      () => {
        onAbort();
        reject(signal.reason);
      },
      { once: true },
    );
  });
}

// A fake feed: one page of one row, after `failures` requests that fail for now.
function flakyFeed(failures: number): SupplierFeed {
  let requests = 0;
  return {
    async fetchPage() {
      requests += 1;
      if (requests <= failures) {
        throw new AppError("SUPPLIER_UNAVAILABLE", "503", { retryable: true });
      }
      return { orders: rows.slice(0, 1), nextCursor: undefined };
    },
    get requests() {
      return requests;
    },
  };
}

test("pages are fetched only when pulled", async () => {
  const feed = newFeed();
  const taken: string[] = [];
  for await (const row of supplierOrders(feed)) {
    taken.push(row.ref);
    if (taken.length === 2) break;
  }
  assert.deepEqual(taken, ["S-1", "S-2"]);
  assert.equal(feed.requests, 1);
});

test("imports placed orders numbered in feed order, prices parsed", async () => {
  const saved: string[] = [];
  const orders = await importOrders(newFeed(), {
    concurrency: 2,
    nextId: createTenantOrderNumbers(() => "A"),
    save: async (order: Order) => {
      saved.push(order.id);
    },
  });
  assert.deepEqual(
    orders.map((order) => order.id),
    ["A-1001", "A-1002", "A-1003", "A-1004", "A-1005"],
  );
  assert.equal(saved.length, 5);
  assert.equal(orders[0]?.status, "placed");
  assert.equal(orders[0]?.subtotalMinor, 2500); // 2 x "12.50"
});

test("a failed save stops the import; the error lists what was saved", async () => {
  const feed = newFeed();
  const saved: string[] = [];
  const result = importOrders(feed, {
    concurrency: 1,
    nextId: createTenantOrderNumbers(() => "A"),
    save: async (order: Order) => {
      saved.push(order.id);
      if (order.id === "A-1002") throw new Error("store down");
    },
  });
  await assert.rejects(result, (error: unknown) => {
    if (!(error instanceof ImportError)) return false;
    assert.equal(error.message, "import stopped (1 saved): could not save A-1002");
    assert.equal(error.code, "IMPORT_STOPPED");
    assert.deepEqual(
      error.saved.map((order) => order.id),
      ["A-1001"],
    );
    if (!(error.cause instanceof AppError)) return false;
    assert.equal(error.cause.code, "SAVE_FAILED");
    assert.equal(String(error.cause.cause), "Error: store down");
    return true;
  });
  assert.deepEqual(saved, ["A-1001", "A-1002"]);
  assert.equal(feed.requests, 1); // was 2: the abort stopped the page 2 fetch
});

test("a bad row becomes a ValidationError that keeps the original", async () => {
  const noLines: SupplierOrder = {
    ref: "S-9",
    tenantId: "acme",
    currency: "USD",
    lines: [],
  };
  const feed = createSupplierFeed([noLines], { pageSize: 2, latencyMs: 0 });
  const result = importOrders(feed, {
    concurrency: 1,
    nextId: createTenantOrderNumbers(() => "A"),
    save: async () => {},
  });
  await assert.rejects(result, (error: unknown) => {
    if (!(error instanceof ImportError)) return false;
    if (!(error.cause instanceof ValidationError)) return false;
    assert.equal(error.cause.message, "supplier row S-9 is invalid");
    assert.equal(String(error.cause.cause), "Error: order A-1001 has no lines");
    return true;
  });
});

test("a row that fails the schema stops the import after the saved rows", async () => {
  const wire: unknown[] = JSON.parse(
    '[{"ref":"S-1","tenantId":"acme","currency":"USD",' +
      '"lines":[{"sku":"MUG","quantity":2,"unitPrice":"12.50"}]},' +
      '{"ref":"S-2","tenantId":"acme","currency":"USD",' +
      '"lines":[{"sku":"MUG","quantity":"2","unitPrice":"12.50"}]}]',
  );
  const feed = createSupplierFeed(wire, { pageSize: 5, latencyMs: 0 });
  const saved: string[] = [];
  const result = importOrders(feed, {
    concurrency: 1,
    nextId: createTenantOrderNumbers(() => "A"),
    save: async (order: Order) => {
      saved.push(order.id);
    },
  });
  await assert.rejects(result, (error: unknown) => {
    if (!(error instanceof ImportError)) return false;
    if (!(error.cause instanceof ValidationError)) return false;
    assert.ok(error.cause.cause instanceof ZodError);
    assert.deepEqual(error.saved.map((order) => order.id), ["A-1001"]);
    return true;
  });
  assert.deepEqual(saved, ["A-1001"]);
});

test("the message of a schema failure names the bad field's path", async () => {
  const row = { ref: "S-3", tenantId: "acme", currency: "USD", lines: [{}] };
  const wire: unknown[] = [row];
  const feed = createSupplierFeed(wire, { pageSize: 5, latencyMs: 0 });
  const result = importOrders(feed, {
    concurrency: 1,
    nextId: createTenantOrderNumbers(() => "A"),
    save: async () => {},
  });
  await assert.rejects(result, (error: unknown) => {
    assert.ok(error instanceof ImportError);
    assert.match(error.message, /^import stopped \(0 saved\): supplier row is invalid: /);
    assert.match(error.message, /lines\.0\.quantity: /);
    return true;
  });
});

test("the first failure aborts the save still in flight", async () => {
  const aborted: string[] = [];
  const result = importOrders(newFeed(), {
    concurrency: 2,
    nextId: createTenantOrderNumbers(() => "A"),
    save: (order, signal) => {
      if (order.id === "A-1002") return Promise.reject(new Error("store down"));
      return hangUntilAborted(signal, () => aborted.push(order.id));
    },
  });
  await assert.rejects(result, { name: "ImportError", code: "IMPORT_STOPPED" });
  assert.deepEqual(aborted, ["A-1001"]);
});

test("the caller's abort ends the import with an AbortError cause", async () => {
  const controller = new AbortController();
  const saving = Promise.withResolvers<void>(); // opened when A-1002's save starts
  const result = importOrders(newFeed(), {
    concurrency: 1,
    nextId: createTenantOrderNumbers(() => "A"),
    signal: controller.signal,
    save: (order, signal) => {
      if (order.id !== "A-1002") return Promise.resolve();
      saving.resolve();
      return hangUntilAborted(signal, () => {});
    },
  });
  await saving.promise;
  controller.abort();
  await assert.rejects(result, (error: unknown) => {
    if (!(error instanceof ImportError) || !Error.isError(error.cause)) return false;
    assert.equal(error.cause.name, "AbortError");
    assert.deepEqual(
      error.saved.map((order) => order.id),
      ["A-1001"],
    );
    return true;
  });
});

test("a failing page fetch is retried after 100 ms, then 200 ms", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const feed = flakyFeed(2);
  const delays: number[] = [];
  let waiting = Promise.withResolvers<void>(); // opened when a retry's wait starts
  const result = importOrders(feed, {
    concurrency: 1,
    nextId: createTenantOrderNumbers(() => "A"),
    save: async () => {},
    retry: {
      attempts: 3,
      baseDelayMs: 100,
      maxDelayMs: 1000,
      random: () => 1, // jitter factor 1: exact waits
      onRetry: (_attempt, _error, delayMs) => {
        delays.push(delayMs);
        waiting.resolve();
      },
    },
  });
  await waiting.promise;
  assert.equal(feed.requests, 1);
  waiting = Promise.withResolvers<void>();
  t.mock.timers.tick(100);
  await waiting.promise;
  assert.equal(feed.requests, 2);
  t.mock.timers.tick(200);
  const orders = await result;
  assert.equal(feed.requests, 3);
  assert.deepEqual(delays, [100, 200]);
  assert.equal(orders.length, 1);
});

test("one supplier's imports never overlap", async () => {
  const locks = new KeyedLock();
  const log: string[] = [];
  const options = (prefix: string): ImportOptions => ({
    concurrency: 2,
    nextId: createTenantOrderNumbers(() => prefix),
    save: async (order: Order) => {
      log.push(order.id);
    },
  });
  const runs = [
    importFromSupplier("sup-1", newFeed(), locks, options("A")),
    importFromSupplier("sup-1", newFeed(), locks, options("B")),
  ];
  assert.equal(locks.isLocked("sup-1"), true);
  await Promise.all(runs);
  assert.deepEqual(log, [
    ...["A-1001", "A-1002", "A-1003", "A-1004", "A-1005"],
    ...["B-1001", "B-1002", "B-1003", "B-1004", "B-1005"],
  ]);
  assert.equal(locks.isLocked("sup-1"), false);
});
