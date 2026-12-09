// file: acme-orders/src/lib/event-bus.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { EventBus } from "./event-bus.mts";

// An interface, on purpose: the bus accepts it (the constraint is `object`).
interface ShopEvents {
  "item.added": { sku: string; quantity: number };
  "cart.cleared": { reason: string };
}

type Equal<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;

test("handlers run in the order they were added, and emit counts them", () => {
  const bus = new EventBus<ShopEvents>();
  const seen: string[] = [];
  bus.on("cart.cleared", (payload) => seen.push(`first:${payload.reason}`));
  bus.on("cart.cleared", (payload) => seen.push(`second:${payload.reason}`));
  assert.equal(bus.emit("cart.cleared", { reason: "done" }), 2);
  assert.deepEqual(seen, ["first:done", "second:done"]);
});

test("emit with no handlers returns 0 and an event only reaches its own handlers", () => {
  const bus = new EventBus<ShopEvents>();
  const seen: string[] = [];
  bus.on("item.added", (payload) => seen.push(payload.sku));
  assert.equal(bus.emit("cart.cleared", { reason: "none listening" }), 0);
  assert.deepEqual(seen, []);
});

test("the function on returns removes that handler only", () => {
  const bus = new EventBus<ShopEvents>();
  const seen: string[] = [];
  const stop = bus.on("item.added", () => seen.push("a"));
  bus.on("item.added", () => seen.push("b"));
  stop();
  stop(); // unsubscribing twice is harmless
  assert.equal(bus.emit("item.added", { sku: "MUG", quantity: 1 }), 1);
  assert.deepEqual(seen, ["b"]);
});

test("a handler may unsubscribe itself while emit runs", () => {
  const bus = new EventBus<ShopEvents>();
  const seen: string[] = [];
  const stop = bus.on("cart.cleared", () => {
    seen.push("once");
    stop();
  });
  bus.on("cart.cleared", () => seen.push("always"));
  assert.equal(bus.emit("cart.cleared", { reason: "x" }), 2);
  assert.equal(bus.emit("cart.cleared", { reason: "y" }), 1);
  assert.deepEqual(seen, ["once", "always", "always"]);
});

test("a throwing handler stops the emit and the error reaches the caller", () => {
  const bus = new EventBus<ShopEvents>();
  const seen: string[] = [];
  bus.on("cart.cleared", () => {
    throw new Error("handler failed");
  });
  bus.on("cart.cleared", () => seen.push("never"));
  assert.throws(() => bus.emit("cart.cleared", { reason: "x" }), /handler failed/);
  assert.deepEqual(seen, []);
});

// Type tests (Section 1.10.8): checked by `npm run typecheck`, harmless to run.
test("type tests: names and payloads are checked", () => {
  const bus = new EventBus<ShopEvents>();
  bus.on("item.added", (payload) => {
    const exact: Equal<typeof payload, { sku: string; quantity: number }> = true;
    assert.equal(exact, true);
  });
  // @ts-expect-error "item.lost" is not an event name
  bus.emit("item.lost", { sku: "MUG", quantity: 1 });
  // @ts-expect-error the payload lacks `quantity`
  bus.emit("item.added", { sku: "MUG" });
  // @ts-expect-error the handler gets an item payload, which has no `reason`
  bus.on("item.added", (payload) => payload.reason);
});
