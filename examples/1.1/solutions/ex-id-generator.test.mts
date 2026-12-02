// file: examples/1.1/solutions/ex-id-generator.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { createIdGenerator } from "./ex-id-generator.mts";

test("next counts up from 1", () => {
  const customers = createIdGenerator("CUS");
  assert.equal(customers.next(), "CUS-1");
  assert.equal(customers.next(), "CUS-2");
});

test("two generators do not share a count", () => {
  const customers = createIdGenerator("CUS");
  const invoices = createIdGenerator("INV");
  customers.next();
  customers.next();
  assert.equal(invoices.next(), "INV-1");
  assert.equal(customers.next(), "CUS-3");
});

test("reset affects only its own generator", () => {
  const customers = createIdGenerator("CUS");
  const invoices = createIdGenerator("INV");
  customers.next();
  invoices.next();
  customers.reset();
  assert.equal(customers.next(), "CUS-1");
  assert.equal(invoices.next(), "INV-2");
});
