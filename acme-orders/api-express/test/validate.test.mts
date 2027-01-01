// file: acme-orders/api-express/test/validate.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import type { NextFunction, Request } from "express";
import * as z from "zod";
import { RequestValidationError, validate } from "../src/validation/validate.mts";
import { nextSpy, stubReq } from "./stubs.mts";

const schemas = {
  params: z.object({ ref: z.string().min(2) }),
  query: z.object({ limit: z.string().transform(Number) }),
  body: z.object({ qty: z.int() }),
};
const good = { params: { ref: "PO-1" }, query: { limit: "5" }, body: { qty: 2 } };
const check = validate(schemas);

// Express 5 gives req.query as a getter on the prototype chain: assignment throws.
function request(parts: { params: unknown; query: unknown; body: unknown }) {
  const req = stubReq<Request>({ params: parts.params, body: parts.body });
  Object.defineProperty(req, "query", { get: () => parts.query, configurable: true });
  return req;
}
type Handler = (req: never, res: never, next: NextFunction) => unknown;
const run = (parts: Parameters<typeof request>[0], handler: Handler = check) => {
  const req = request(parts);
  const { next, calls } = nextSpy();
  handler(req as never, {} as never, next);
  return { req, calls };
};
const failure = (calls: unknown[][]) => calls[0]?.[0] as RequestValidationError;

test("a request that fits all three schemas calls next once, with nothing", () => {
  const { req, calls } = run(good);
  assert.deepEqual(calls, [[]]);
  assert.deepEqual(req.params, { ref: "PO-1" });
  assert.deepEqual(req.body, { qty: 2 });
});

test("each place can fail, with its own default code and `where`", () => {
  const cases = [
    ["params", { ...good, params: { ref: "x" } }, "INVALID_PARAMS"],
    ["query", { ...good, query: { limit: 5 } }, "INVALID_QUERY"],
    ["body", { ...good, body: { qty: 1.5 } }, "INVALID_BODY"],
  ] as const;
  for (const [where, parts, code] of cases) {
    const { calls } = run(parts);
    assert.equal(calls.length, 1, where);
    assert.equal(failure(calls).where, where);
    assert.equal(failure(calls).code, code);
    assert.equal(failure(calls).status, 400);
  }
});

test("a code passed for a place replaces the default, only for that place", () => {
  const custom = validate(schemas, { body: "INVALID_ORDER" });
  const body = run({ ...good, body: { qty: "x" } }, custom);
  assert.equal(failure(body.calls).code, "INVALID_ORDER");
  const query = run({ ...good, query: { limit: 5 } }, custom);
  assert.equal(failure(query.calls).code, "INVALID_QUERY");
});

test("params are checked first, then query, then body", () => {
  const bad = { params: { ref: "x" }, query: { limit: 5 }, body: { qty: "x" } };
  assert.equal(failure(run(bad).calls).where, "params");
  assert.equal(failure(run({ ...bad, params: good.params }).calls).where, "query");
  assert.equal(failure(run({ ...bad, params: good.params, query: good.query }).calls)
    .where, "body");
});

test("the parsed query is what a later read of req.query sees", () => {
  const { req } = run(good);
  assert.deepEqual(req.query, { limit: 5 }); // the number, not the string "5"
  assert.equal(Object.keys(req).includes("query"), true);
  // A second validate on the same request replaces it again: the property stays
  // configurable. Its schema reads the number the first one left.
  const again = validate({ query: z.object({ limit: z.int().transform((n) => n * 2) }) });
  const { next, calls } = nextSpy();
  again(req as never, {} as never, next);
  assert.deepEqual(calls, [[]]);
  assert.deepEqual(req.query, { limit: 10 });
});

test("the message is `path: message` per issue, joined by a semicolon", () => {
  const line = z.object({ qty: z.int() });
  const nested = validate({ body: z.object({ lines: z.array(line) }) });
  const { calls } = run({ ...good, body: { lines: [{ qty: 1 }, { qty: "x" }] } }, nested);
  assert.match(failure(calls).message, /^lines\.1\.qty: /);
  const two = validate({ body: z.object({ a: z.string(), b: z.string() }) });
  const message = failure(run({ ...good, body: {} }, two).calls).message;
  assert.deepEqual(message.split("; ").map((part) => part.split(":")[0]), ["a", "b"]);
});

test("a failure calls next once, with the error, and leaves the failing place", () => {
  const { req, calls } = run({ ...good, body: { qty: "x" } });
  assert.equal(calls.length, 1);
  assert.ok(calls[0]?.[0] instanceof RequestValidationError);
  assert.deepEqual(req.body, { qty: "x" });
});

test("keys the schema does not name are stripped; a place with no schema stays", () => {
  const only = validate({ body: z.object({ qty: z.int() }) });
  const { req } = run({ ...good, body: { qty: 1, admin: true } }, only);
  assert.deepEqual(req.body, { qty: 1 });
  assert.deepEqual(req.query, { limit: "5" });
});
