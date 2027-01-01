// file: acme-orders/api-express/test/declared-length.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import type { Request } from "express";
import { HttpError } from "../../server/src/http/body.mts";
import { declaredLength } from "../src/middleware/declared-length.mts";
import { nextSpy, stubReq } from "./stubs.mts";

const guard = declaredLength(100);
const run = (headers: Record<string, string>) => {
  const { next, calls } = nextSpy();
  guard(stubReq<Request>({ headers }), {} as never, next);
  return calls;
};

test("a Content-Length over the limit goes to next as a 413", () => {
  const calls = run({ "content-length": "101" });
  assert.equal(calls.length, 1);
  const error = calls[0]?.[0];
  assert.ok(error instanceof HttpError);
  assert.equal(error.status, 413);
  assert.equal(error.code, "BODY_TOO_LARGE");
  assert.equal(error.message, "body over 100 bytes");
});

test("a Content-Length equal to the limit is passed on", () => {
  assert.deepEqual(run({ "content-length": "100" }), [[]]);
});

test("no Content-Length, or one that is not a number, is passed on", () => {
  assert.deepEqual(run({}), [[]]);
  assert.deepEqual(run({ "content-length": "abc" }), [[]]);
});
