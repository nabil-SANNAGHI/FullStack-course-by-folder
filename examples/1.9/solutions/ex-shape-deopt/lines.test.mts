// file: examples/1.9/solutions/ex-shape-deopt/lines.test.mts
// Run: node --test --test-timeout=5000 <file>
import assert from "node:assert/strict";
import { test } from "node:test";
import * as before from "../../exercises/ex-shape-deopt/lines.mts";
import * as after from "./lines.mts";
import type { LineRow } from "./lines.mts";

const rows: readonly LineRow[] = [
  { sku: "PEN", quantity: 2, unitMinor: 125, discountMinor: 0 },
  { sku: "INK", quantity: 3, unitMinor: 499, discountMinor: 100 },
  { sku: "PAD", quantity: 1, unitMinor: 350, discountMinor: 350 },
];

test("totals are unchanged by the fix", () => {
  const totals = rows.map((row) => after.lineTotal(after.buildLine(row)));
  const old = rows.map((row) => before.lineTotal(before.buildLine(row)));
  assert.deepEqual(totals, old);
  assert.deepEqual(totals, [250, 1_397, 0]);
});

test("every line has the same keys in the same order", () => {
  const shapes = new Set(rows.map((row) => Object.keys(after.buildLine(row)).join(",")));
  assert.deepEqual([...shapes], ["sku,quantity,unitMinor,discountMinor"]);
});
