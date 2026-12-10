// file: acme-orders/src/orders/pricing.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { sku } from "../domain/ids.mts";
import { money } from "../domain/money.mts";
import { createPricer, priceOrder } from "./pricing.mts";
import type { PricingPolicy } from "./pricing.mts";

const policy: PricingPolicy = {
  currency: "USD",
  promotions: [
    {
      code: "SAVE5",
      minSubtotalMinor: 5000,
      amountOffMinor: 500,
      percentOffBps: 0,
      startsAtMs: 1795737600000, // 2026-11-27T00:00:00Z
      endsAtMs: 1795996800000, // 2026-11-30T00:00:00Z
    },
  ],
  shippingMinor: 499,
  freeShippingFromMinor: 7500,
};

const DURING = 1795867200000; // 2026-11-28T12:00:00Z
const AFTER = 1796126400000; // 2026-12-01T12:00:00Z

const mugs = (quantity: number) => [{ sku: sku("MUG"), quantity, unitPriceMinor: 2000 }];

test("same input, same output, and the input lines are unchanged", () => {
  const lines = mugs(3);
  assert.deepEqual(priceOrder(lines, policy, DURING), priceOrder(lines, policy, DURING));
  assert.deepEqual(lines, [{ sku: sku("MUG"), quantity: 3, unitPriceMinor: 2000 }]);
});

test("3 x 2000 with SAVE5 active: discount, then shipping", () => {
  assert.deepEqual(priceOrder(mugs(3), policy, DURING), {
    subtotal: money(6000, "USD"),
    total: money(5999, "USD"), // 6000 - 500 + 499
    applied: ["SAVE5"],
  });
});

test("an expired promotion is not applied", () => {
  assert.deepEqual(priceOrder(mugs(3), policy, AFTER), {
    subtotal: money(6000, "USD"),
    total: money(6499, "USD"),
    applied: [],
  });
});

test("free shipping is judged on the discounted amount", () => {
  assert.equal(priceOrder(mugs(4), policy, DURING).total.amountMinor, 7500); // 8000 - 500
  const lines = [{ sku: sku("TEAPOT"), quantity: 3, unitPriceMinor: 2600 }]; // 7800
  assert.equal(priceOrder(lines, policy, DURING).total.amountMinor, 7799); // 7300 + 499
});

test("a quantity that is not a non-negative integer throws RangeError", () => {
  for (const quantity of [1.5, -1]) {
    assert.throws(() => priceOrder(mugs(quantity), policy, DURING), RangeError);
  }
});

test("createPricer reads the injected clock and logs exactly one line", () => {
  const messages: string[] = [];
  const price = createPricer(policy, {
    now: () => DURING, // a fixed clock
    log: (message) => {
      messages.push(message); // a recording logger
    },
  });
  assert.equal(price(mugs(3)).total.amountMinor, 5999);
  assert.deepEqual(messages, ["priced 1 line(s): total 5999 [SAVE5]"]);
});

test("10% off rounds half to even, then shipping", () => {
  const tenOff: PricingPolicy = {
    ...policy,
    promotions: [
      {
        code: "TEN",
        minSubtotalMinor: 0,
        amountOffMinor: 0,
        percentOffBps: 1000, // 10%
        startsAtMs: 1795737600000, // 2026-11-27T00:00:00Z
        endsAtMs: 1795996800000, // 2026-11-30T00:00:00Z
      },
    ],
  };
  const mug = sku("MUG");
  const one = (unitPriceMinor: number) => [{ sku: mug, quantity: 1, unitPriceMinor }];
  assert.equal(priceOrder(one(1999), tenOff, DURING).total.amountMinor, 2298); // -200
  // 10% of 1005 is 100.5: half to even gives 100 (half-up would give 101)
  assert.equal(priceOrder(one(1005), tenOff, DURING).total.amountMinor, 1404);
});
