// file: examples/5.7/exercises/ex-latency/check-latency.mts
// Usage: see run-all.sh. SOLUTION=1 checks solutions/ex-latency. Runs under node:test:
// the 9 tests of the live contract suite on the wrapped fake (the suite registers 9
// tests per adapter), then what only a latency wrapper can show.
import assert from "node:assert/strict";
import { test } from "node:test";
import type { SupplierOrder } from "../../../../acme-orders/src/index.mts";
import {
  createMemoryAdapter,
} from "../../../../acme-orders/api-nest/src/data/memory-adapter.mts";
import type {
  OrderRepository,
} from "../../../../acme-orders/api-nest/src/data/order-repository.mts";
import { order } from "../../../../acme-orders/api-nest/test/helpers.mts";
import {
  describeOrderRepository,
} from "../../../../acme-orders/api-nest/test/order-repository.suite.mts";
import { load } from "../harness.mts";

type Exercise = typeof import("./latency.mts");
const { withLatency } = await load<Exercise>(import.meta.dirname, "latency.mjs");

const MS = 40;
const EARLY = 35; // a timer may fire about a millisecond early; the bound is a floor

describeOrderRepository("fake with latency", async (_t, tenant) => ({
  repository: withLatency(createMemoryAdapter({ tenant }), 5),
}));

// A spy that records each call it receives, answers like an empty store.
function spy(calls: unknown[][]): OrderRepository {
  return {
    get: async (ref) => { calls.push(["get", ref]); return undefined; },
    put: async (o) => { calls.push(["put", o.ref]); },
    putAll: async (os) => { calls.push(["putAll", os.length]); },
    list: async (after, limit) => {
      calls.push(["list", after, limit]);
      return { items: [], more: false };
    },
    exportLines() {
      calls.push(["exportLines"]);
      return createMemoryAdapter({ tenant: () => "t" }).exportLines();
    },
  };
}
const timed = async (run: () => Promise<unknown>): Promise<number> => {
  const start = performance.now();
  await run();
  return performance.now() - start;
};
const drain = async (stream: AsyncIterable<unknown>): Promise<void> => {
  for await (const chunk of stream) void chunk;
};

test("each call waits at least the latency", async () => {
  const slow = withLatency(spy([]), MS);
  const one: SupplierOrder = order("A");
  const waits = [
    await timed(() => slow.get("A")),
    await timed(() => slow.put(one)),
    await timed(() => slow.putAll([one])),
    await timed(() => slow.list(0, 5)),
    await timed(() => drain(slow.exportLines())),
  ];
  assert.ok(waits.every((ms) => ms >= EARLY), `waits: ${waits.map(Math.round)}`);
});

test("the wrapper returns before the wait ends; the waits do not stack", async () => {
  const slow = withLatency(spy([]), MS);
  const started = performance.now();
  const pending = slow.get("A");
  assert.ok(performance.now() - started < EARLY, "get blocked the caller");
  const stream = slow.exportLines();
  assert.ok(performance.now() - started < EARLY, "exportLines blocked the caller");
  await pending;
  await drain(stream);
  assert.ok(performance.now() - started < 3 * MS, "the waits did not overlap");
});

test("every argument reaches the wrapped adapter once, in the order called", async () => {
  const calls: unknown[][] = [];
  const slow = withLatency(spy(calls), 1);
  await slow.get("a-1");
  await slow.put(order("B"));
  await slow.putAll([order("C"), order("D")]);
  await slow.list(7, 3);
  await drain(slow.exportLines());
  assert.deepEqual(calls, [
    ["get", "a-1"], ["put", "B"], ["putAll", 2], ["list", 7, 3], ["exportLines"],
  ]);
});

test("a rejection of the wrapped adapter reaches the caller", async () => {
  const failing: OrderRepository = {
    ...spy([]), get: async () => { throw new Error("boom"); },
  };
  await assert.rejects(withLatency(failing, 1).get("A"), { message: "boom" });
});

process.on("exit", (code) => {
  console.log(code === 0
    ? "PASS: the wrapped fake passes the contract suite and every call waits"
    : "FAIL: ex-latency: make every call wait, and keep the contract");
});
