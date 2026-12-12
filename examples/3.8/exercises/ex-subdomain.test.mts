// file: examples/3.8/exercises/ex-subdomain.test.mts
// T=examples/3.8/exercises
// Your file:  node --import tsx --test $T/ex-subdomain.test.mts
// Solution:   SOLUTION=1 node --import tsx --test $T/ex-subdomain.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";

const target = process.env["SOLUTION"] === "1" ? "../solutions" : ".";
const { tenantFromHost } = (await import(
  `${target}/ex-subdomain.mts`
)) as typeof import("./ex-subdomain.mts");

test("a subdomain of localhost is the tenant, with or without a port", () => {
  assert.equal(tenantFromHost("acme.localhost:3000"), "acme");
  assert.equal(tenantFromHost("globex.localhost"), "globex");
});

test("host names are not case sensitive", () => {
  assert.equal(tenantFromHost("ACME.localhost:3000"), "acme");
});

test("no subdomain, no header or another base domain means public", () => {
  assert.equal(tenantFromHost("localhost:3000"), "public");
  assert.equal(tenantFromHost(null), "public");
  assert.equal(tenantFromHost("acme.example.com"), "public");
  assert.equal(tenantFromHost("acme.localhost.evil.com"), "public");
});

test("more than one label before the base, or an odd label, means public", () => {
  assert.equal(tenantFromHost("a.b.localhost"), "public");
  assert.equal(tenantFromHost("-acme.localhost"), "public");
  assert.equal(tenantFromHost("ac_me.localhost"), "public");
  assert.equal(tenantFromHost(".localhost"), "public");
});
