// file: examples/3.10/exercises/ex-rate/ex-rate.test.mts
// Your file:  node --test examples/3.10/exercises/ex-rate/ex-rate.test.mts
// Solution:   SOLUTION=1 node --test examples/3.10/exercises/ex-rate/ex-rate.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";

const target = process.env["SOLUTION"] === "1" ? "../../solutions/ex-rate" : ".";
const { classify, samples } = (await import(
  `${target}/ex-rate.mts`
)) as typeof import("./ex-rate.mts");

test("five samples, one line each, a bound gets the better rating", () => {
  assert.deepEqual(classify(samples), [
    "LCP 2500 good",
    "LCP 4001 poor",
    "CLS 0.25 needs-improvement",
    "INP 200 good",
    "TTFB 801 needs-improvement",
  ]);
});

test("an empty list gives no lines", () => {
  assert.deepEqual(classify([]), []);
});
