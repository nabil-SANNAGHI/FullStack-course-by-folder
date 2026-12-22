// file: acme-orders/server/test/error-handler.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { AppError, ValidationError } from "acme-orders";
import type { ErrorCode } from "acme-orders";
import { HttpError } from "../src/http/body.mts";
import { STATUS_BY_CODE, mapError } from "../src/http/error-handler.mts";

// The tests read no clock, port or file; a thrown value goes in, a Mapped comes out.
const failure = (): unknown => {
  try {
    return new URL("http://"); // a TypeError from our own mistake
  } catch (error) {
    return error;
  }
};

test("an HttpError keeps its status, code and message", () => {
  const mapped = mapError(new HttpError(413, "BODY_TOO_LARGE", "body over 10 bytes"));
  assert.deepEqual(mapped, {
    status: 413,
    code: "BODY_TOO_LARGE",
    message: "body over 10 bytes",
    operational: true,
    clientGone: false,
  });
});

test("a ValidationError is 400 and says why", () => {
  const mapped = mapError(new ValidationError("quantity below 1"));
  assert.equal(mapped.status, 400);
  assert.equal(mapped.code, "INVALID_INPUT");
  assert.equal(mapped.message, "quantity below 1");
});

test("a 5xx AppError shows its code and no message", () => {
  const mapped = mapError(new AppError("SUPPLIER_UNAVAILABLE", "10.0.0.7 refused"));
  assert.equal(mapped.status, 503);
  assert.equal(mapped.code, "SUPPLIER_UNAVAILABLE");
  assert.equal(mapped.operational, true);
  assert.equal("message" in mapped, false);
});

test("a TypeError is a bug: 500 INTERNAL, nothing about it", () => {
  for (const bug of [new TypeError("secret detail"), failure()]) {
    const mapped = mapError(bug);
    assert.deepEqual(mapped, {
      status: 500,
      code: "INTERNAL",
      operational: false,
      clientGone: false,
    });
  }
});

test("a thrown string is a bug too", () => {
  const mapped = mapError("out of stock");
  assert.equal(mapped.status, 500);
  assert.equal(mapped.code, "INTERNAL");
  assert.equal(mapped.operational, false);
  assert.equal("message" in mapped, false);
});

test("a client that left maps to status 0 for each leaving code", () => {
  for (const code of ["ECONNRESET", "EPIPE", "ERR_STREAM_PREMATURE_CLOSE", "ABORT_ERR"]) {
    const mapped = mapError(Object.assign(new Error("gone"), { code }));
    assert.equal(mapped.status, 0);
    assert.equal(mapped.code, code);
    assert.equal(mapped.clientGone, true);
    assert.equal(mapped.operational, true);
  }
});

test("a URIError is 400 BAD_URL", () => {
  const mapped = mapError(new URIError("URI malformed"));
  assert.equal(mapped.status, 400);
  assert.equal(mapped.code, "BAD_URL");
  assert.equal(mapped.operational, true);
});

// Written out, not read from STATUS_BY_CODE: a changed status is a changed API.
const expected: Record<ErrorCode, number> = {
  INVALID_INPUT: 400,
  SUPPLIER_UNAVAILABLE: 503,
  SAVE_FAILED: 500,
  IMPORT_STOPPED: 500,
};

test("every ErrorCode has its status, and the code reaches the caller", () => {
  assert.deepEqual(Object.keys(STATUS_BY_CODE).sort(), Object.keys(expected).sort());
  for (const [code, status] of Object.entries(expected) as [ErrorCode, number][]) {
    const mapped = mapError(new AppError(code, "detail"));
    assert.equal(mapped.status, status);
    assert.equal(mapped.code, code);
    assert.equal(mapped.message === undefined, status >= 500);
  }
});
