// file: acme-orders/src/health.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { getHealth } from "./health.mts";

test("getHealth reports the service as ok", () => {
  assert.deepEqual(getHealth(), { service: "acme-orders", status: "ok" });
});
