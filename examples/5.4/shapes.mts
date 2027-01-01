// file: examples/5.4/shapes.mts
import * as z from "zod";

// Wire shape: what a client may send. The schema is the DTO and the type's source.
const orderBody = z.object({
  ref: z.string().min(1),
  currency: z.string().regex(/^[A-Z]{3}$/),
  lines: z.array(z.object({ sku: z.string().min(1), qty: z.int().positive() })),
});
// Domain shape: the parsed value the core works with.
type Order = z.output<typeof orderBody>;
// Persisted shape: what the store keeps, with fields the client never sees.
interface Row { order_ref: string; ccy: string; lines: string; version: number }

// Mappers are pure functions: one shape in, another out, nothing else touched.
const toRow = (o: Order, version: number): Row =>
  ({ order_ref: o.ref, ccy: o.currency, lines: JSON.stringify(o.lines), version });
const toWire = (row: Row): Order => ({
  ref: row.order_ref, currency: row.ccy,
  lines: JSON.parse(row.lines) as Order["lines"],
});

const sent = { ref: "PO-1", currency: "EUR", lines: [{ sku: "A", qty: 2 }],
  version: 99 };
const domain = orderBody.parse(sent);
const row = toRow(domain, 1);
console.log("wire", JSON.stringify(sent));
console.log("domain", JSON.stringify(domain));
console.log("stored", JSON.stringify(row));
console.log("mapped", JSON.stringify(toWire(row)));
