// file: acme-orders/web/src/domain/money.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { formatMoney } from "./money.ts";

test("formats integer cents as dollars", () => {
  assert.equal(formatMoney({ amountMinor: 1999, currency: "USD" }, "en-US"), "$19.99");
  assert.equal(formatMoney({ amountMinor: 5, currency: "USD" }, "en-US"), "$0.05");
  assert.equal(formatMoney({ amountMinor: -500, currency: "USD" }, "en-US"), "-$5.00");
});

test("uses the currency's own number of minor digits", () => {
  // "\u00A5" is the yen sign, written as an escape (no literal special characters).
  assert.equal(
    formatMoney({ amountMinor: 1500, currency: "JPY" }, "en-US"),
    "\u00A51,500",
  );
});

test("rejects amounts that are not integers", () => {
  assert.throws(() => formatMoney({ amountMinor: 19.99, currency: "USD" }, "en-US"), {
    name: "RangeError",
  });
});
