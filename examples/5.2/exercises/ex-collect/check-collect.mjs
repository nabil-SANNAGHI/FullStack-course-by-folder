// file: examples/5.2/exercises/ex-collect/check-collect.mjs
// Usage (repository root): node examples/5.2/exercises/ex-collect/check-collect.mjs
// Solution: SOLUTION=1, same command (checks examples/5.2/solutions/ex-collect).
// No server: the by-hand stubs of Section 5.2.9, so the check is fast and exact.
import * as z from "zod";
import { finish, load, test } from "../harness.mjs";
import { RequestValidationError, nextSpy, stubReq } from "../lab.mts";

const { validateAll } = await load(import.meta.dirname, "collect-validate.mts");
// Keys in the order body, query, params on purpose: the order checked is fixed.
const schemas = {
  body: z.object({ qty: z.int("not an integer").transform((n) => n + 1) }),
  query: z.object({ limit: z.string().regex(/^\d+$/, "not digits").transform(Number) }),
  params: z.object({
    ref: z.string().min(2, "too short").transform((s) => s.toUpperCase()),
  }),
};
function run(parts, codes) {
  const req = stubReq(parts);
  // Like Express's req.query: a getter, so an assignment throws (Section 5.2.4).
  Object.defineProperty(req, "query", { get: () => parts.query, configurable: true,
    enumerable: true });
  const { next, calls } = nextSpy();
  validateAll(schemas, codes)(req, {}, next);
  return { req, calls, error: calls[0]?.[0] };
}
const good = { params: { ref: "a-1" }, query: { limit: "5" }, body: { qty: 2 } };
const all = run(good);
test("all three pass: next() once with no argument, every value replaced",
  all.calls.length === 1 && all.calls[0].length === 0 && all.req.query.limit === 5 &&
  all.req.body.qty === 3 && all.req.params.ref === "A-1");
validateAll({ query: z.object({ limit: z.number().transform((n) => n * 2) }) })(
  all.req, {}, nextSpy().next);
test("a second validateAll on the same request replaces query again, and it stays "
  + "enumerable", all.req.query.limit === 10 && Object.keys(all.req).includes("query"));
const bad = { params: { ref: "A" }, query: { limit: "x" }, body: { qty: "2" } };
const every = run(bad);
test("three places fail: one next(error), a RequestValidationError",
  every.calls.length === 1 && every.error instanceof RequestValidationError);
test("its where and code are the first failing place's",
  every.error?.where === "params" && every.error?.code === "INVALID_PARAMS" &&
  every.error?.status === 400);
test("its message holds every issue, params then query then body",
  every.error?.message === "ref: too short; limit: not digits; qty: not an integer");
const later = run({ ...good, query: { limit: "x" }, body: { qty: "2" } },
  { query: "BAD_LIST", body: "BAD_BODY" });
test("query and body fail: where is query, code is the one given for query",
  later.error?.where === "query" && later.error?.code === "BAD_LIST" &&
  later.error?.message === "limit: not digits; qty: not an integer");
const lastParts = { ...good, body: { qty: 1.5 } };
const last = run(lastParts, { body: "INVALID_ORDER" });
test("only the body fails: where body, the code given for body",
  last.error?.where === "body" && last.error?.code === "INVALID_ORDER");
test("a failure replaces nothing, not even a place that passed",
  last.req.query.limit === "5" && last.req.params === lastParts.params &&
  last.req.body === lastParts.body);
const partial = stubReq({ params: { ref: "a-1" } });
Object.defineProperty(partial, "query", { get: () => ({ limit: "5" }),
  configurable: true, enumerable: true });
const spy = nextSpy();
validateAll({ query: schemas.query })(partial, {}, spy.next);
test("a place with no schema is left alone",
  spy.calls.length === 1 && spy.calls[0].length === 0 &&
  partial.params.ref === "a-1" && partial.query.limit === 5);
finish("every failing place is reported, in a fixed order; nothing half-applied",
  "ex-collect: validateAll reports the issues of all three places, params first");
