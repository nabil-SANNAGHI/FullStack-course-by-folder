// file: examples/1.7/solutions/ex-swallowed-error.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { loadTenantSettings, ValidationError } from "./ex-swallowed-error.mts";

test("reads valid settings", () => {
  const json = '{"currency": "USD", "tax": {"rate": 0.07}}';
  assert.deepEqual(loadTenantSettings(json), { currency: "USD", taxRate: 0.07 });
});

test("malformed JSON becomes a ValidationError with the SyntaxError as cause", () => {
  assert.throws(
    () => loadTenantSettings('{"currency": "USD",'),
    (error: unknown) =>
      error instanceof ValidationError && error.cause instanceof SyntaxError,
  );
});

test("any other error is rethrown unchanged", () => {
  // "null" is valid JSON, so reading null.currency throws a TypeError.
  assert.throws(() => loadTenantSettings("null"), TypeError);
});
