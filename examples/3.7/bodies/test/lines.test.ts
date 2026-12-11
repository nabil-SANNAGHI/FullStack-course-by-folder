// file: examples/3.7/bodies/test/lines.test.ts
import assert from "node:assert/strict";
import { mock, test } from "node:test";
import { NextRequest } from "next/server";
import { POST } from "../app/api/lines/route";
import { addLine, type ApiError } from "../src/api/core";

function call(body: string, cookie?: string): Promise<Response> {
  const headers = new Headers({ "content-type": "application/json" });
  if (cookie !== undefined) headers.set("cookie", cookie);
  return POST(new NextRequest("http://t/api/lines", { method: "POST", body, headers }));
}

const good = JSON.stringify({ tenant: "acme", sku: "tea-01", quantity: 2 });

test("no cookie gives 401 before the body is read", async () => {
  const res = await call("not json");
  assert.equal(res.status, 401);
});

test("malformed JSON gives 400 invalid_json", async () => {
  const res = await call("{", "session=tok-ana");
  assert.equal(res.status, 400);
  assert.equal(((await res.json()) as ApiError).error.code, "invalid_json");
});

test("a bad field gives 400 with field messages", async () => {
  const res = await call('{"tenant":"acme","sku":"x","quantity":0}', "session=tok-ana");
  assert.equal(res.status, 400);
  const body = (await res.json()) as ApiError;
  assert.deepEqual(body.error.fields?.quantity, ["Order at least 1."]);
});

test("another tenant gives 403 and an unknown sku 404", async () => {
  const other = JSON.stringify({ tenant: "globex", sku: "tea-01", quantity: 1 });
  assert.equal((await call(other, "session=tok-ana")).status, 403);
  const unknown = JSON.stringify({ tenant: "acme", sku: "zzz-99", quantity: 1 });
  assert.equal((await call(unknown, "session=tok-ana")).status, 404);
});

test("a good body gives 201 and the parsed line", async () => {
  const res = await call(good, "session=tok-ana");
  assert.equal(res.status, 201);
  assert.deepEqual(await res.json(), { tenant: "acme", sku: "tea-01", quantity: 2 });
});

test("a thrown failure gives a generic 500 body", async () => {
  mock.method(console, "error", () => {});
  const down = JSON.stringify({ tenant: "acme", sku: "down-00", quantity: 1 });
  const res = await call(down, "session=tok-ana");
  assert.equal(res.status, 500);
  assert.equal(((await res.json()) as ApiError).error.message, "Something went wrong.");
});

test("the core function runs with plain arguments", () => {
  const line = { tenant: "acme", sku: "cup-02", quantity: 11 };
  const reply = addLine({ tenant: "acme" }, line);
  assert.equal(reply.status, 400);
});
