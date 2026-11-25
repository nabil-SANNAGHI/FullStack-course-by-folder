// file: acme-orders/web/src/domain/money.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { formatMoney, roundHalfEven, taxOf } from "./money.ts";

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

test("builds one formatter per locale and currency, then reuses it", (t) => {
  // Counts constructor calls, the cost Section 2.10.9 measures; restored after the test.
  const built = t.mock.method(Intl, "NumberFormat").mock;
  const eur = (amountMinor: number) => ({ amountMinor, currency: "EUR" });
  for (const amountMinor of [100, 250, 999]) formatMoney(eur(amountMinor), "de-DE");
  assert.equal(built.callCount(), 1);
  formatMoney(eur(100), "fr-FR"); // another locale: its own formatter
  assert.equal(built.callCount(), 2);
});

test("rounds exact ties to the even neighbour", () => {
  assert.equal(roundHalfEven(825, 10), 82); // 82.5: 82 is even
  assert.equal(roundHalfEven(835, 10), 84); // 83.5: 84 is even
  assert.equal(roundHalfEven(826, 10), 83); // 82.6 is not a tie
  assert.equal(roundHalfEven(-825, 10), -82);
});

test("taxes $10.00 at 825 basis points as 82 cents, where half up gives 83", () => {
  const usd = (amountMinor: number) => ({ amountMinor, currency: "USD" });
  assert.deepEqual(taxOf(usd(1000), 825), usd(82));
  assert.equal(Math.round((1000 * 825) / 10_000), 83); // the rule we did not choose
  assert.deepEqual(taxOf(usd(14_700), 825), usd(1213)); // 1212.75 is not a tie
});

test("refuses amounts outside the safe integer range", () => {
  const huge = { amountMinor: Number.MAX_SAFE_INTEGER, currency: "USD" };
  assert.throws(() => taxOf(huge, 825), { name: "RangeError" });
  assert.throws(() => roundHalfEven(1, 0), { name: "RangeError" });
});
