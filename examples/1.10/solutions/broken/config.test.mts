// file: examples/1.10/solutions/ex-satisfies-config/config.test.mts
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { summary, tenants } from "./config.mts";

test("the summary is unchanged", () => {
  assert.deepEqual(summary(), [
    "acme: on, limit 50",
    "globex: off, limit 0",
    "initech: on, limit 10",
  ]);
});

test("the source has no non-null assertion", () => {
  const source = readFileSync(new URL("./config.mts", import.meta.url), "utf8");
  assert.equal(/[\w\])]!(?!=)/.test(source), false);
});

test("type tests: known keys are present, unknown keys fail", () => {
  const limit: number = tenants.acme.limit;
  // @ts-expect-error umbrella is not a tenant
  const missing = tenants.umbrella;
  assert.equal(limit, 50);
  assert.equal(missing, undefined);
});
