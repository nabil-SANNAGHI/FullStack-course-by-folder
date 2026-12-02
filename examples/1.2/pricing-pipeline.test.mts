// file: examples/1.2/pricing-pipeline.test.mts
import { test } from "node:test";
import assert from "node:assert/strict";

type AmountStep = (amountMinor: number) => number;

function pipe(...steps: readonly AmountStep[]): AmountStep {
  return (amountMinor) => steps.reduce((value, step) => step(value), amountMinor);
}

function amountOff(offMinor: number): (minMinor: number) => AmountStep {
  return (minMinor) => (amountMinor) =>
    amountMinor >= minMinor ? Math.max(0, amountMinor - offMinor) : amountMinor;
}

function shipping(feeMinor: number, freeFromMinor: number): AmountStep {
  return (amountMinor) =>
    amountMinor >= freeFromMinor ? amountMinor : amountMinor + feeMinor;
}

const checkout = pipe(amountOff(500)(5000), shipping(499, 7500));

test("each step alone", () => {
  assert.equal(amountOff(500)(5000)(4999), 4999); // below the minimum
  assert.equal(shipping(499, 7500)(7500), 7500); // threshold is inclusive
});

test("the free-shipping threshold sees the discounted amount", () => {
  assert.equal(checkout(7800), 7799); // 7300 after discount, so shipping is charged
});
