// file: examples/3.8/exercises/ex-writes.test.mts
// T=examples/3.8/exercises
// Your file:  node --import tsx --test $T/ex-writes.test.mts
// Solution:   SOLUTION=1 node --import tsx --test $T/ex-writes.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";

const target = process.env["SOLUTION"] === "1" ? "../solutions" : ".";
const { rejectsWrite } = (await import(
  `${target}/ex-writes.mts`
)) as typeof import("./ex-writes.mts");

test("POST, PUT and PATCH without a key are refused", () => {
  for (const method of ["POST", "PUT", "PATCH"]) {
    assert.equal(rejectsWrite(method, "/api/orders", false), true, method);
  }
});

test("DELETE without a key is refused, also below /api/orders", () => {
  assert.equal(rejectsWrite("DELETE", "/api/orders", false), true);
  assert.equal(rejectsWrite("DELETE", "/api/orders/o-7", false), true);
});

test("a key lets every write through", () => {
  for (const method of ["POST", "PUT", "PATCH", "DELETE"]) {
    assert.equal(rejectsWrite(method, "/api/orders", true), false, method);
  }
});

test("reads and the OPTIONS preflight never need a key", () => {
  for (const method of ["GET", "HEAD", "OPTIONS"]) {
    assert.equal(rejectsWrite(method, "/api/orders", false), false, method);
  }
});

test("other paths are not covered, including look-alikes", () => {
  assert.equal(rejectsWrite("DELETE", "/api/products/p-1", false), false);
  assert.equal(rejectsWrite("DELETE", "/api/orders-archive", false), false);
});
