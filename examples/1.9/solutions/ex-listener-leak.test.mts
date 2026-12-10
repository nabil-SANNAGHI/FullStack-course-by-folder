// file: examples/1.9/solutions/ex-listener-leak.test.mts
// Run: node --disable-warning=ExperimentalWarning --test --test-timeout=5000 <file>
import assert from "node:assert/strict";
import { test } from "node:test";
import { queryObjects } from "node:v8";
import { watchOrder, WatchedOrder } from "./ex-listener-leak.mts";

const live = (): number => queryObjects(WatchedOrder, { format: "count" });
const nextTask = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

test("a change event still reaches a watched order", () => {
  const bus = new EventTarget();
  const order = new WatchedOrder("A-1");
  const screen = new AbortController();
  watchOrder(bus, order, screen.signal);
  bus.dispatchEvent(new Event("change"));
  assert.equal(order.status, "shipped");
  screen.abort();
});

test("aborting the signal frees every watched order", async () => {
  await nextTask(); // the first test's order is gone after one macrotask
  const bus = new EventTarget();
  const before = live();
  const screens = new AbortController();
  for (let i = 0; i < 100; i += 1) {
    watchOrder(bus, new WatchedOrder(`A-${i}`), screens.signal);
  }
  assert.equal(live() - before, 100); // the bus keeps them while they are watched
  screens.abort();
  await nextTask();
  assert.equal(live() - before, 0);
});
