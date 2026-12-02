// file: examples/1.1/solutions/ex-scope-sim.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import type { Scope } from "./ex-scope-sim.mts";
import { resolve } from "./ex-scope-sim.mts";

const moduleScope: Scope = new Map([
  ["rate", { initialized: true, value: 2000 }],
  ["tenant", { initialized: true, value: "acme" }],
]);

test("an inner binding shadows an outer one; other names resolve outward", () => {
  const inner: Scope = new Map([["rate", { initialized: true, value: 2100 }]]);
  assert.equal(resolve("rate", [inner, moduleScope]), 2100);
  assert.equal(resolve("tenant", [inner, moduleScope]), "acme");
});

test("a binding in its TDZ throws even when an outer scope has the name", () => {
  const inner: Scope = new Map([["rate", { initialized: false, value: undefined }]]);
  assert.throws(() => resolve("rate", [inner, moduleScope]), {
    name: "ReferenceError",
    message: "Cannot access 'rate' before initialization",
  });
});

test("a name in no scope is not defined", () => {
  assert.throws(() => resolve("missing", [moduleScope]), {
    name: "ReferenceError",
    message: "missing is not defined",
  });
});
