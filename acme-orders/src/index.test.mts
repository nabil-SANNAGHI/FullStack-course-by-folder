// file: acme-orders/src/index.test.mts
// Imports the core by its package name (self-reference, Section 1.8.6), as other code
// will; nothing here reaches into src/ directly.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { test } from "node:test";
import * as core from "acme-orders";

test("the public API exports exactly these names", () => {
  // A contract: adding or removing an export is a deliberate change to this list.
  assert.deepEqual(Object.keys(core), [
    "AppError",
    "ImportError",
    "KeyedLock",
    "Order",
    "ValidationError",
    "addMoney",
    "createOrderEvents",
    "createPricer",
    "err",
    "exportOrdersCsv",
    "formatMoney",
    "importFromSupplier",
    "importOrders",
    "money",
    "ok",
    "orderId",
    "parseMoney",
    "parseSupplierOrder",
    "sku",
    "tenantId",
  ]);
});

test("exportOrdersCsv loads the CSV module and returns the CSV", async () => {
  const order = new core.Order(core.orderId("A-1"), core.tenantId("t1"), "EUR");
  order.addLine({ sku: core.sku("PEN"), quantity: 3, unitPriceMinor: 100 });
  const csv = await core.exportOrdersCsv([order]);
  assert.equal(csv, "id,tenant,status,currency,subtotal_minor\nA-1,t1,draft,EUR,300\n");
});

test("a deep import outside exports is refused", async () => {
  const specifier = "acme-orders/src/lib/retry.mts"; // a variable: tsc rejects it as text
  await assert.rejects(import(specifier), { code: "ERR_PACKAGE_PATH_NOT_EXPORTED" });
});

test("CommonJS code can require the core", () => {
  // A child process with plain node: tsx's require hook would load a second copy.
  // execFileSync runs a program, waits, and returns its output (Chapter 4.9);
  // process.execPath is the path of the node that runs this test.
  const consumer = join(import.meta.dirname, "cjs-consumer.cts");
  const output = execFileSync(process.execPath, [consumer], { encoding: "utf8" });
  assert.equal(
    output,
    "same object on the second require: true\n" +
      "exportOrdersCsv is a function\n" +
      "header: id,tenant,status,currency,subtotal_minor\n",
  );
});
