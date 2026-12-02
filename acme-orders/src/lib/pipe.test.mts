// file: acme-orders/src/lib/pipe.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { pipe } from "./pipe.mts";
import type { AmountStep } from "./pipe.mts";

const double: AmountStep = (n) => n * 2;
const addOne: AmountStep = (n) => n + 1;

test("pipe() with no steps returns its input", () => {
  assert.equal(pipe()(5), 5);
});

test("pipe runs the steps left to right", () => {
  assert.equal(pipe(double, addOne)(5), 11); // addOne(double(5))
  assert.equal(pipe(addOne, double)(5), 12); // double(addOne(5))
});
