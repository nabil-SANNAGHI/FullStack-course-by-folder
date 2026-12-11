// file: examples/3.7/exercises/ex-error-shape.test.mts
// T=examples/3.7/exercises
// Your file:  node --import tsx --test $T/ex-error-shape.test.mts
// Solution:   SOLUTION=1 node --import tsx --test $T/ex-error-shape.test.mts
import assert from "node:assert/strict";
import { mock, test } from "node:test";
import * as z from "zod";

const target = process.env["SOLUTION"] === "1" ? "../solutions" : ".";
const { NotFoundError, flatten, toReply } = (await import(
  `${target}/ex-error-shape.mts`
)) as typeof import("./ex-error-shape.mts");

const schema = z.object({ quantity: z.int().min(1, "Order at least 1.") });

test("bad JSON gives 400 invalid_json", () => {
  const reply = toReply(catchError(() => JSON.parse("{")));
  assert.equal(reply.status, 400);
  assert.equal(reply.body.error.code, "invalid_json");
});

test("a failed schema gives 400 invalid_body with field messages", () => {
  const parsed = schema.safeParse({ quantity: 0 });
  assert.ok(!parsed.success);
  const reply = toReply(parsed.error);
  assert.equal(reply.status, 400);
  assert.equal(reply.body.error.code, "invalid_body");
  assert.deepEqual(reply.body.error.fields, flatten(parsed.error));
  assert.deepEqual(reply.body.error.fields?.["quantity"], ["Order at least 1."]);
});

test("a missing thing gives 404 not_found", () => {
  const reply = toReply(new NotFoundError("No product zzz-99."));
  assert.deepEqual(reply, {
    status: 404,
    body: { error: { code: "not_found", message: "No product zzz-99." } },
  });
});

test("any other failure gives 500 and never leaks its message", () => {
  mock.method(console, "error", () => {});
  for (const thrown of [new Error("connect ECONNREFUSED 10.0.0.5:5432"), "boom", null]) {
    const reply = toReply(thrown);
    assert.equal(reply.status, 500);
    assert.equal(reply.body.error.code, "internal");
    assert.doesNotMatch(JSON.stringify(reply), /ECONNREFUSED|boom/);
  }
});

test("every reply has exactly the one shape", () => {
  const replies = [toReply(new NotFoundError("x")), toReply(new SyntaxError("x"))];
  for (const reply of replies) {
    assert.deepEqual(Object.keys(reply.body), ["error"]);
    assert.deepEqual(Object.keys(reply.body.error), ["code", "message"]);
  }
});

function catchError(run: () => unknown): unknown {
  try {
    run();
  } catch (error) {
    return error;
  }
  throw new Error("expected a throw");
}
