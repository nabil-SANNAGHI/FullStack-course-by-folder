// file: examples/1.12/zod-types.mts
import * as z from "zod";

const line = z.object({ sku: z.string(), quantity: z.int() }).readonly();
type Line = z.infer<typeof line>;
interface Written {
  readonly sku: string;
  readonly quantity: number;
}
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
  ? true
  : false; // Section 1.11.5
const same: Equal<Line, Written> = true;
const input = z.number().optional().transform((n) => String(n ?? 0));
type In = z.input<typeof input>;
type Out = z.output<typeof input>;
const inValue: In = undefined;
const outValue: Out = "0";
console.log(same, inValue, outValue);
