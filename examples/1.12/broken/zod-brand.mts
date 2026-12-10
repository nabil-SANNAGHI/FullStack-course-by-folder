// file: examples/1.12/broken/zod-brand.mts
import * as z from "zod";

const sku = z.string().brand<"Sku">();
type Sku = z.infer<typeof sku>;

const plain: string = "MUG-1";
const stock: Sku = plain; // a plain string is not a Sku
console.log(stock);
