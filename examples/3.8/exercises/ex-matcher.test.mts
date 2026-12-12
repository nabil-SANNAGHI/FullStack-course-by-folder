// file: examples/3.8/exercises/ex-matcher.test.mts
// T=examples/3.8/exercises
// Your file:  node --import tsx --test $T/ex-matcher.test.mts
// Solution:   SOLUTION=1 node --import tsx --test $T/ex-matcher.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";

const target = process.env["SOLUTION"] === "1" ? "../solutions" : ".";
const { config, runsProxy } = (await import(
  `${target}/ex-matcher.mts`
)) as typeof import("./ex-matcher.mts");

const key = { "Idempotency-Key": "k-1" };

test("Proxy runs for a keyless request to /api/orders", () => {
  assert.equal(runsProxy(config.matcher, "/api/orders", {}), true);
});

test("Proxy runs for a keyless request below /api/orders", () => {
  assert.equal(runsProxy(config.matcher, "/api/orders/o-7", {}), true);
});

test("Proxy is skipped when the key is there, whatever the header's case", () => {
  assert.equal(runsProxy(config.matcher, "/api/orders", key), false);
  assert.equal(runsProxy(config.matcher, "/api/orders", { "idempotency-key": "x" }), false);
});

test("Proxy does not run for other paths", () => {
  assert.equal(runsProxy(config.matcher, "/api/products", {}), false);
  assert.equal(runsProxy(config.matcher, "/api/orders-archive", {}), false);
});

test("the header is declared in lower case, as Section 3.8.3 ran it", () => {
  const keys = config.matcher.flatMap((entry) => entry.missing ?? []);
  assert.deepEqual(keys, [{ type: "header", key: "idempotency-key" }]);
});
