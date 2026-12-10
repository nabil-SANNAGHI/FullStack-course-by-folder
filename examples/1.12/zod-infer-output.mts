// file: examples/1.12/zod-infer-output.mts
// Section 1.12.12: z.infer is the parsed (output) type, not the input type.
import * as z from "zod";

type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
  ? true
  : false; // Section 1.11.5

const price = z.string().transform((text) => text.length);
const isOutput: Equal<z.infer<typeof price>, z.output<typeof price>> = true;
const isInput: Equal<z.infer<typeof price>, z.input<typeof price>> = false;
console.log(isOutput, isInput, price.parse("1200"));
