// file: acme-orders/server/test/core-import.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { createPricer, sku } from "acme-orders";

const policy = {
  currency: "EUR",
  promotions: [],
  shippingMinor: 500,
  freeShippingFromMinor: 5000,
};

test("the server imports the core by its package name", () => {
  const price = createPricer(policy, { now: () => 0, log: () => {} });
  const quote = price([{ sku: sku("MUG"), quantity: 2, unitPriceMinor: 1000 }]);
  assert.equal(quote.total.amountMinor, 2500);
});
