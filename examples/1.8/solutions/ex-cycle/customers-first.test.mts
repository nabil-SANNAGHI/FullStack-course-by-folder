// file: examples/1.8/solutions/ex-cycle/customers-first.test.mts
// Each test file runs in its own process (Section 1.1.7), so customers.mts loads first.
import assert from "node:assert/strict";
import { test } from "node:test";
import * as customers from "./customers.mts";
import * as orders from "./orders.mts";
import * as tax from "./tax.mts";

test("every export works when customers.mts loads first", () => {
  assert.equal(customers.DEFAULT_COUNTRY, "DE");
  assert.equal(orders.ORDER_CURRENCY, "EUR");
  assert.equal(tax.taxLabel("FR"), "VAT 20% on EUR");
  assert.equal(customers.describeCustomer("Ada"), "Ada (DE, VAT 19% on EUR)");
  const order = orders.describeOrder("A-1001", 4250);
  assert.equal(order, "A-1001: 4250 cents in EUR, ships to DE");
});
