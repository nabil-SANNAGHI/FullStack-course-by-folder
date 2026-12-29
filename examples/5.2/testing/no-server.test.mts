// file: examples/5.2/testing/no-server.test.mts
// Level 1 and 2: no server. validate and the error layer on stubs; the service over a
// fake repository, with no Express at all.
import assert from "node:assert/strict";
import { test } from "node:test";
import { handleError, HttpError } from "../handle-error-cut.mts";
import { newOrder } from "../layers/orders/schemas.mts";
import { createService, MAX_QTY } from "../compose/orders/service.mts";
import { memoryRepository } from "../compose/repository.mts";
import { validate, RequestValidationError } from "../validate-cut.mts";
import { nextSpy, stubReq, stubRes } from "./stubs.mts";

const check = validate({ body: newOrder }, { body: "INVALID_ORDER" });

test("validate passes a good body on and keeps the parsed value", () => {
  const req: Parameters<typeof check>[0] = stubReq({
    body: { ref: "A-1", qty: 2, extra: true },
  });
  const { next, calls } = nextSpy();
  check(req, stubRes().res, next);
  assert.deepEqual(calls, [[]]);
  assert.deepEqual(req.body, { ref: "A-1", qty: 2 });
});

test("validate sends a bad body to next as a 400 error", () => {
  const { next, calls } = nextSpy();
  check(stubReq({ body: { ref: "", qty: 1.5 } }), stubRes().res, next);
  const error = calls[0]?.[0];
  assert.ok(error instanceof RequestValidationError);
  assert.equal(error.status, 400);
  assert.equal(error.code, "INVALID_ORDER");
});

test("the error layer answers 500 with a code only", () => {
  const { res, rec } = stubRes();
  handleError(res, new Error("secret detail"), () => undefined);
  assert.equal(rec.status, 500);
  assert.deepEqual(rec.bodies, [{ error: { code: "INTERNAL" } }]);
  assert.equal(new HttpError(404, "X", "").status, 404);
});

test("a handler with four parameters is an error handler", () => {
  const handler = (_e: unknown, _q: unknown, _s: unknown, _n: unknown) => undefined;
  assert.equal(handler.length, 4);
  assert.equal(check.length, 3);
});

test("the service enforces the quantity rule over a fake repository", () => {
  const repository = memoryRepository();
  const service = createService(repository);
  assert.throws(() => service.place({ ref: "A-1", qty: MAX_QTY + 1 }), /qty above/);
  assert.equal(repository.find("A-1"), undefined);
  service.place({ ref: "A-1", qty: 2 });
  assert.deepEqual(service.get("A-1"), { ref: "A-1", qty: 2 });
});
