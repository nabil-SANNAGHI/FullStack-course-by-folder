// file: examples/1.12/clinic-infer-fixed.mts
import * as z from "zod";

const line = z.object({ sku: z.string(), quantity: z.int(), note: z.string() });
export type Line = z.infer<typeof line>; // the only definition of the shape

function ship(item: Line): string {
  return `${item.sku} x${item.quantity} (${item.note})`;
}
console.log(ship(line.parse({ sku: "MUG-1", quantity: 2, note: "gift" })));
