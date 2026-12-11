// file: examples/3.7/exercises/ex-classify.test.mts
// T=examples/3.7/exercises
// Your file:  node --import tsx --test $T/ex-classify.test.mts
// Solution:   SOLUTION=1 node --import tsx --test $T/ex-classify.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import type { Read } from "./ex-classify.mts";

const target = process.env["SOLUTION"] === "1" ? "../solutions" : ".";
const { HANDLERS, classify } = (await import(
  `${target}/ex-classify.mts`
)) as typeof import("./ex-classify.mts");

// The rules of Section 3.7.5, one read at a time.
const RULES: Record<Read, "static" | "dynamic"> = {
  constant: "static",
  "memory-array": "static",
  "cached-helper": "static",
  "request-url": "dynamic",
  cookies: "dynamic",
  clock: "dynamic",
  random: "dynamic",
  connection: "dynamic",
};

for (const [read, mode] of Object.entries(RULES) as [Read, string][]) {
  test(`a handler that reads only ${read} is ${mode}`, () => {
    assert.equal(classify([read]).mode, mode);
  });
}

test("a handler that reads nothing is static", () => {
  assert.equal(classify([]).mode, "static");
});

test("one dynamic read decides, whatever its position", () => {
  assert.equal(classify(["cached-helper", "cookies"]).mode, "dynamic");
  assert.equal(classify(["cookies", "cached-helper"]).mode, "dynamic");
  assert.equal(classify(["cached-helper", "constant", "clock"]).deciding, "clock");
});

const EXPECTED: Record<string, "static" | "dynamic"> = {
  "/api/rates": "static",
  "/api/stock": "static",
  "/api/stamp": "dynamic",
  "/api/me": "dynamic",
};

for (const [path, expected] of Object.entries(EXPECTED)) {
  test(`${path} is ${expected}, and the reason names the rule`, () => {
    const reads = HANDLERS[path];
    assert.ok(reads !== undefined);
    const verdict = classify(reads);
    assert.equal(verdict.mode, expected);
    assert.ok(verdict.reason.length >= 20, "write a reason of one sentence");
    if (expected === "dynamic") {
      assert.ok(verdict.deciding !== null);
      assert.ok(verdict.reason.includes(verdict.deciding));
    } else {
      assert.equal(verdict.deciding, null);
    }
  });
}
