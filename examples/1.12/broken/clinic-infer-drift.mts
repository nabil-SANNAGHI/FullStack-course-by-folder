// file: examples/1.12/broken/clinic-infer-drift.mts
import * as z from "zod";

const line = z.object({ sku: z.string(), quantity: z.int(), note: z.string() });
type Line = z.infer<typeof line>;

interface OldLine { // written by hand before the schema existed
  readonly sku: string;
  readonly quantity: number;
}
type Equal<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false; // 1.11.5

function ship(old: OldLine): string {
  return `${old.sku} x${old.quantity}`;
}
const parsed: Line = line.parse({ sku: "MUG-1", quantity: 2, note: "gift" });
console.log(ship(parsed)); // compiles: a Line has every property an OldLine needs

const same: Equal<Line, OldLine> = true; // the type test that goes red
console.log(same);
