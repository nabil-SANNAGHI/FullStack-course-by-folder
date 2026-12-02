// file: examples/1.2/solutions/ex-bind-this.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import type { Rate } from "./ex-bind-this.mts";
import { bindThis } from "./ex-bind-this.mts";

function taxOf(this: Rate, ...amountsMinor: number[]): number {
  const sum = amountsMinor.reduce((total, amount) => total + amount, 0);
  // Inputs chosen to divide evenly; rounding money is taught in Chapter 1.4.
  return (sum * this.rateBps) / 10000;
}

test("bindThis matches bind, and a later call cannot change this", () => {
  const vat: Rate = { rateBps: 2000 };
  const zero: Rate = { rateBps: 0 };
  const mine = bindThis(taxOf, vat, 1000);
  const builtIn = taxOf.bind(vat, 1000);
  assert.equal(mine(), builtIn()); // preset only: 200
  assert.equal(mine(4000), builtIn(4000)); // preset + 4000: 1000
  assert.equal(mine.call(zero, 4000), builtIn.call(zero, 4000)); // zero ignored
  assert.equal(mine.call(zero, 4000), 1000);
});
