// file: acme-orders/src/legacy/tax-rates.test.mts
// The declaration in tax-rates.d.mts is a promise about tax-rates.mjs. These tests
// check it against the real module, for the cases they list and no others.
import assert from "node:assert/strict";
import { test } from "node:test";
import { REGIONS, assertRegion, isRegion, rateBps } from "./tax-rates.mjs";

test("every listed region has a rate and passes isRegion", () => {
  assert.ok(REGIONS.length > 0);
  for (const region of REGIONS) {
    assert.equal(isRegion(region), true, region);
    assert.equal(Number.isInteger(rateBps(region)), true, region);
  }
});

test("isRegion refuses unknown text and non-text", () => {
  for (const input of ["XX", "", "constructor", "us-ca", 7, null, undefined]) {
    assert.equal(isRegion(input), false, String(input));
  }
});

test("assertRegion throws a RangeError for an unknown region", () => {
  assert.throws(() => assertRegion("XX"), {
    name: "RangeError",
    message: "unknown region: XX",
  });
  assert.doesNotThrow(() => assertRegion("DE"));
});
