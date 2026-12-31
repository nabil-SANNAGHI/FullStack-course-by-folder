// file: examples/5.7/row-mapper-run.mts
// Stores a three-line order with the mapper, reads the rows back and compares.
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import type { SupplierOrder } from "./order-cut.mts";
import { MapperError, toHead, toLineRows, toOrder } from "./row-mapper.mts";
import { SCHEMA } from "./sqlite-adapter.mts";

const original: SupplierOrder = {
  ref: "PO-7", tenantId: "acme", currency: "EUR",
  lines: [
    { sku: "A-1", quantity: 2, unitPrice: "9.50" },
    { sku: "B-2", quantity: 1, unitPrice: "120.00" },
    { sku: "C-3", quantity: 12, unitPrice: "0.05" },
  ],
};
const db = new DatabaseSync(":memory:");
db.exec(SCHEMA);
const saved = db.prepare(`INSERT INTO orders (tenant, ref, supplier_tenant, currency)
  VALUES ('t-a', ?, ?, ?) RETURNING seq`).get(...toHead(original));
for (const l of toLineRows(original)) {
  db.prepare("INSERT INTO order_lines VALUES (?, ?, ?, ?, ?)")
    .run(Number(saved?.["seq"]), l["line_no"] as number, l["sku"] as string,
      l["quantity"] as number, l["unit_price"] as string);
}
const head = db.prepare("SELECT * FROM orders WHERE ref = 'PO-7'").get()!;
const lines = db.prepare("SELECT * FROM order_lines ORDER BY line_no").all();
const price = lines[0]?.["unit_price"];
console.log("unit_price in the row:", typeof price, price);

const same = {
  seq: 1, tenant: "t-a", ref: "PO-7", supplier_tenant: "acme", currency: "EUR",
};
try {
  assert.deepStrictEqual(head, same);
} catch (e) {
  console.log("raw row:", (e as Error).message.split("\n")[0]);
}
assert.deepStrictEqual({ ...head }, same);
console.log("spread row equals it: true");
assert.deepStrictEqual(toOrder(head, lines), original);
console.log("mapped equals original: true");

const swapped = [lines[2]!, lines[0]!, lines[1]!];
console.log("rows arrive as:", swapped.map((l) => l["sku"]).join(" "));
console.log("toOrder gives:", toOrder(head, swapped).lines.map((l) => l.sku).join(" "));
try {
  toOrder(head, [lines[0]!, lines[2]!]);
} catch (e) {
  console.log(e instanceof MapperError ? "MapperError:" : "other:", (e as Error).message);
}
