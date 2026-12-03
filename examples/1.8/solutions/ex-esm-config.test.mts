// file: examples/1.8/solutions/ex-esm-config.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { tenantDefaults } from "./ex-esm-config.mts";

test("reads the tenant defaults from the JSON file", () => {
  assert.deepEqual(tenantDefaults(), { currency: "EUR", taxRateBps: 1900 });
});
