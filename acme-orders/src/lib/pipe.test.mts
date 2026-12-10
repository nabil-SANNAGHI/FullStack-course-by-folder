// file: acme-orders/src/lib/pipe.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { pipe } from "./pipe.mts";
import type { Step } from "./pipe.mts";

type Equal<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;

const double: Step<number> = (n) => n * 2;
const addOne: Step<number> = (n) => n + 1;

test("pipe() with no steps returns its input", () => {
  assert.equal(pipe()(5), 5);
});

test("pipe runs the steps left to right", () => {
  assert.equal(pipe(double, addOne)(5), 11); // addOne(double(5))
  assert.equal(pipe(addOne, double)(5), 12); // double(addOne(5))
});

// Section 1.11.9: each step may change the type; the compiler checks the joins.
test("pipe composes steps of different types", () => {
  const label = pipe(double, (n) => `total ${n}`, (text) => text.length);
  assert.equal(label(5), 8); // "total 10" has 8 characters
  const exact: Equal<typeof label, Step<number, number>> = true; // type test
  assert.equal(exact, true);
  // @ts-expect-error the second step wants a number, the first step gives a string
  pipe((n: number) => String(n), (n: number) => n + 1);
});

test("pipe accepts a spread of steps of one type", () => {
  const steps: Step<number>[] = [double, addOne, double];
  assert.equal(pipe(...steps)(1), 6);
});
