// file: acme-orders/src/lib/errors.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  AppError,
  ERROR_CODES,
  ValidationError,
  errorMessage,
  isRetryable,
} from "./errors.mts";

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

// Section 1.11.9: the codes are data, and a subclass carries its code in its type.
test("ERROR_CODES lists the four codes and ErrorCode is derived from it", () => {
  assert.deepEqual([...ERROR_CODES], [
    "INVALID_INPUT",
    "SUPPLIER_UNAVAILABLE",
    "SAVE_FAILED",
    "IMPORT_STOPPED",
  ]);
});

test("type tests: a ValidationError carries the literal code INVALID_INPUT", () => {
  const error = new ValidationError("bad");
  const code: "INVALID_INPUT" = error.code; // compiles: the type is the literal
  assert.equal(code, "INVALID_INPUT");
  const general: AppError = error; // an AppError<"INVALID_INPUT"> is an AppError
  assert.equal(general.code, "INVALID_INPUT");
  // @ts-expect-error a ValidationError is not an AppError<"SAVE_FAILED">
  const wrong: AppError<"SAVE_FAILED"> = error;
  assert.equal(wrong.code, "INVALID_INPUT");
});
