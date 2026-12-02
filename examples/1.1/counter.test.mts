// file: examples/1.1/counter.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { makeCounter } from "./counter-lib.mts";

test("a new counter starts at zero", () => {
  assert.equal(makeCounter().current(), 0);
});

test("two counters do not share their count", () => {
  const first = makeCounter();
  const second = makeCounter();
  first.increment();
  first.increment();
  assert.equal(second.increment(), 1);
  assert.equal(first.current(), 2);
});
