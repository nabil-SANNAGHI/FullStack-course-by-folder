// file: acme-orders/src/orders/regional-tax.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { money } from "../domain/money.mts";
import { taxForRegion } from "./regional-tax.mts";

test("a known region gives the tax in minor units", () => {
  // 1000 cents at 7.25 percent is 72.5 cents: half-even rounds to 72 (Section 1.4.5)
  assert.deepEqual(taxForRegion(money(1000, "USD"), "US-CA"), {
    ok: true,
    value: money(72, "USD"),
  });
  assert.deepEqual(taxForRegion(money(1000, "EUR"), "DE"), {
    ok: true,
    value: money(190, "EUR"),
  });
});

test("a tie rounds half-even, as taxOf does", () => {
  // 50 cents at 19 percent is 9.5 cents: the even neighbour is 10
  // 150 cents at 19 percent is 28.5 cents: the even neighbour is 28
  for (const [net, tax] of [[50, 10], [150, 28]] as const) {
    assert.deepEqual(taxForRegion(money(net, "EUR"), "DE"), {
      ok: true,
      value: money(tax, "EUR"),
    });
  }
});

test("an unknown region is an Err, not a throw", () => {
  const result = taxForRegion(money(1000, "USD"), "XX");
  assert.equal(result.ok, false);
  assert.equal(!result.ok && result.error.message, 'unknown tax region: "XX"');
  assert.equal(!result.ok && result.error.code, "INVALID_INPUT");
});
