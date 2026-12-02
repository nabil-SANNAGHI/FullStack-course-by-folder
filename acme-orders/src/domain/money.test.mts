// file: acme-orders/src/domain/money.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  addMoney,
  allocate,
  formatMoney,
  money,
  parseMoney,
  percentOf,
  roundHalfEven,
  taxOf,
} from "./money.mts";
import type { Money } from "./money.mts";

const usd = (amountMinor: number): Money => money(amountMinor, "USD");
const minor = (shares: readonly Money[]): number[] => shares.map((s) => s.amountMinor);

test("parseMoney reads decimal text exactly and rejects what it cannot", () => {
  assert.deepEqual(parseMoney("19.99", "USD"), usd(1999));
  assert.deepEqual(parseMoney("-0.5", "USD"), usd(-50));
  assert.deepEqual(parseMoney("1500", "JPY"), money(1500, "JPY"));
  assert.throws(() => parseMoney("19.999", "USD"), RangeError); // 3 decimals
  assert.throws(() => parseMoney("1e3", "USD"), RangeError); // exponent form
  assert.throws(() => parseMoney("90071992547409.92", "USD"), RangeError); // 2^53 cents
  assert.throws(() => money(0, "US"), RangeError); // malformed currency code
});

test("formatMoney matches web/ for small, negative and huge amounts", () => {
  assert.equal(formatMoney(usd(1999), "en-US"), "$19.99");
  assert.equal(formatMoney(usd(-5), "en-US"), "-$0.05");
  assert.equal(formatMoney(usd(-500), "en-US"), "-$5.00");
  assert.equal(formatMoney(money(1500, "JPY"), "en-US"), "¥1,500");
  const max = usd(Number.MAX_SAFE_INTEGER); // 2^53 - 1 cents
  assert.equal(formatMoney(max, "en-US"), "$90,071,992,547,409.91");
  // \u00a0: the no-break space de-DE puts before the sign (Section 1.4.5)
  assert.equal(formatMoney(money(123456, "EUR"), "de-DE"), "1.234,56\u00a0€");
});

test("roundHalfEven, percentOf and taxOf round once, half to even", () => {
  const ties = [roundHalfEven(5, 2), roundHalfEven(7, 2), roundHalfEven(-5, 2)];
  assert.deepEqual(ties, [2, 4, -2]); // 2.5, 3.5, -2.5
  assert.deepEqual(taxOf(usd(1000), 825), usd(82)); // 82.5 -> 82, as in web/
  assert.deepEqual(percentOf(usd(1999), 1000), usd(200)); // 199.9 -> 200
  assert.deepEqual(percentOf(usd(1005), 1000), usd(100)); // 100.5 -> 100
});

test("addMoney refuses to mix currencies", () => {
  assert.deepEqual(addMoney(usd(1999), usd(1)), usd(2000));
  assert.throws(() => addMoney(usd(1), money(1, "EUR")), {
    message: "cannot add USD and EUR",
  });
});

test("allocate gives every unit to someone, largest remainders first", () => {
  assert.deepEqual(minor(allocate(usd(1000), [1, 1, 1])), [334, 333, 333]);
  assert.deepEqual(minor(allocate(usd(-1000), [1, 1, 1])), [-334, -333, -333]);
  assert.deepEqual(minor(allocate(usd(5), [1, 1, 1, 1, 1, 1])), [1, 1, 1, 1, 1, 0]);
  assert.deepEqual(minor(allocate(usd(100), [1, 2])), [33, 67]); // 33.3, 66.6
});
