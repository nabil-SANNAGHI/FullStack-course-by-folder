// file: examples/1.8/solutions/ex-lazy-invoice/invoices.test.mts
// Imports invoices.mts, not main.mts: main prints demo output.
import assert from "node:assert/strict";
import { test } from "node:test";
import { renderInvoice } from "./invoices.mts";
import { loadLog } from "./load-log.mts";

test("importing invoices.mts does not load the PDF module", () => {
  assert.deepEqual(loadLog, []);
});

test("the first invoice loads it once; the second reuses it", async () => {
  const first = await renderInvoice({ id: "A-1001", totalCents: 4250 });
  const second = await renderInvoice({ id: "A-1002", totalCents: 999 });
  assert.equal(first, "PDF invoice A-1001: 42.50 EUR");
  assert.equal(second, "PDF invoice A-1002: 9.99 EUR");
  assert.deepEqual(loadLog, ["invoice module loaded"]);
});
