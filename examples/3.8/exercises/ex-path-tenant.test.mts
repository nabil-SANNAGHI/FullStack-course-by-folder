// file: examples/3.8/exercises/ex-path-tenant.test.mts
// T=examples/3.8/exercises
// Your file:  node --import tsx --test $T/ex-path-tenant.test.mts
// Solution:   SOLUTION=1 node --import tsx --test $T/ex-path-tenant.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";

const target = process.env["SOLUTION"] === "1" ? "../solutions" : ".";
const { routeTenant } = (await import(
  `${target}/ex-path-tenant.mts`
)) as typeof import("./ex-path-tenant.mts");

const tenant = (headers: Headers) => headers.get("x-tenant-id");

test("/t/:tenant/rest is rewritten to /rest with the tenant header", () => {
  const routed = routeTenant("/t/globex/who", new Headers());
  assert.equal(routed.rewriteTo, "/who");
  assert.equal(tenant(routed.headers), "globex");
});

test("the tenant home page maps to /", () => {
  assert.equal(routeTenant("/t/globex", new Headers()).rewriteTo, "/");
  assert.equal(routeTenant("/t/globex/", new Headers()).rewriteTo, "/");
});

test("a client-sent x-tenant-id is overwritten, with and without a prefix", () => {
  const sent = new Headers({ "x-tenant-id": "acme" });
  assert.equal(tenant(routeTenant("/t/globex/who", sent).headers), "globex");
  const plain = routeTenant("/who", sent);
  assert.equal(plain.rewriteTo, null);
  assert.equal(tenant(plain.headers), "public");
});

test("other request headers are kept and the input is not changed", () => {
  const sent = new Headers({ "x-tenant-id": "acme", cookie: "session=tok-ana" });
  const routed = routeTenant("/t/globex/who", sent);
  assert.equal(routed.headers.get("cookie"), "session=tok-ana");
  assert.equal(sent.get("x-tenant-id"), "acme");
});

test("odd tenant names and look-alike prefixes are not tenants", () => {
  for (const path of ["/t", "/t/", "/tx/globex/who", "/t/Glo bex/who", "/t/-x/who"]) {
    const routed = routeTenant(path, new Headers());
    assert.equal(routed.rewriteTo, null, path);
    assert.equal(tenant(routed.headers), "public", path);
  }
});
