// file: acme-orders/src/lib/errors.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { AppError, ValidationError, errorMessage, isRetryable } from "./errors.mts";

test("coded errors keep name, code, cause and the retry flag", () => {
  const root = new Error("order A-1001 has no lines");
  const error = new ValidationError("supplier row S-9 is invalid", { cause: root });
  assert.equal(String(error), "ValidationError: supplier row S-9 is invalid");
  assert.equal(error instanceof AppError && error instanceof Error, true);
  assert.equal(error.code, "INVALID_INPUT");
  assert.equal(error.cause, root);
  assert.equal("cause" in new AppError("SAVE_FAILED", "x"), false);
  const down = new AppError("SUPPLIER_UNAVAILABLE", "503", { retryable: true });
  assert.equal(isRetryable(down), true);
  assert.equal(isRetryable(error), false);
  assert.equal(isRetryable(new Error("plain")), false);
  assert.equal(errorMessage(error), "supplier row S-9 is invalid");
  assert.equal(errorMessage("a thrown string"), "a thrown string");
});
