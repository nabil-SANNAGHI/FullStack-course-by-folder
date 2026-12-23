// file: acme-orders/server/test/leaky-handlers.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { setImmediate as tick } from "node:timers/promises";
import { queryObjects } from "node:v8";
import {
  handle,
  keptIds,
  listenerCount,
  QuoteRecord,
  reset,
  SHAPES,
} from "./fixtures/leaky-handlers.mts";
import type { Shape } from "./fixtures/leaky-handlers.mts";

// One test for each shape. The count is of live objects, not of bytes: queryObjects
// collects garbage first, then counts the QuoteRecords still reachable, so a number
// of the heap (heapUsed), which moves with the collector, is never read.
const REQUESTS = 200;
const limit = { timeout: 30_000 };
const live = (): number => queryObjects(QuoteRecord, { format: "count" });
const LISTENS = new Set<Shape>(["emitter", "abort", "context"]); // they add listeners
const BOUNDED = new Set<Shape>(["cache", "array"]); // a fixed one keeps its last 10
const newest = Array.from({ length: 10 }, (_, i) => REQUESTS - 10 + i);

for (const shape of SHAPES) {
  const name = `${shape}: the leaky handler keeps every record, the fixed one does not`;
  test(name, limit, async (t) => {
    const warned: string[] = [];
    const onWarning = (warning: Error): void => void warned.push(warning.name);
    process.on("warning", onWarning);
    t.after(() => { // also when an assertion fails: timers would keep the process alive
      process.off("warning", onWarning);
      reset();
    });
    assert.equal(handle(shape, "leaky", 0), "req-0"); // the real request context's id
    assert.equal(handle(shape, "leaky", 1), "req-1");
    for (let i = 2; i < REQUESTS; i++) handle(shape, "leaky", i);
    await tick(); // a promise's finally() runs in a later turn
    assert.equal(live(), REQUESTS);
    assert.equal(listenerCount(shape), LISTENS.has(shape) ? REQUESTS : null);
    reset();
    assert.equal(live(), 0); // reset() lets go of everything: the fixed run starts clean

    for (let i = 0; i < REQUESTS; i++) handle(shape, "fixed", i);
    await tick();
    assert.equal(live(), BOUNDED.has(shape) ? 10 : 0);
    assert.equal(listenerCount(shape), LISTENS.has(shape) ? 0 : null);
    assert.deepEqual(keptIds(shape), BOUNDED.has(shape) ? newest : null);
    // 200 listeners on one target would print this warning; the fixture turns it off.
    assert.deepEqual(warned.filter((n) => n === "MaxListenersExceededWarning"), []);
  });
}
