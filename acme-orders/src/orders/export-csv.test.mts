// file: acme-orders/src/orders/export-csv.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { ordersToCsv } from "./export-csv.mts";
import { Order } from "./order.mts";

test("ordersToCsv quotes fields with a comma, a quote or a line break", () => {
  const order = new Order('A-1 "rush"', "acme,books", "EUR");
  order.addLine({ sku: "PEN", quantity: 3, unitPriceMinor: 100 });
  const other = new Order("A-2", "line\nbreak", "GBP");
  assert.equal(
    ordersToCsv([order, other]),
    "id,tenant,status,currency,subtotal_minor\n" +
      '"A-1 ""rush""","acme,books",draft,EUR,300\n' +
      'A-2,"line\nbreak",draft,GBP,0\n',
  );
});

test("ordersToCsv of no orders is the header line only", () => {
  assert.equal(ordersToCsv([]), "id,tenant,status,currency,subtotal_minor\n");
});
