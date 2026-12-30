// file: examples/5.4/schema-or-class.mts
import * as z from "zod";

const schema = z.object({ ref: z.string().min(1) });
type FromSchema = z.output<typeof schema>;
class OrderDto { ref = ""; }
interface OrderShape { ref: string }

const bad = { ref: 1 };
const asClass: OrderDto = Object.assign(new OrderDto(), bad);
const asShape = bad as unknown as OrderShape;
const asType = bad as unknown as FromSchema;

console.log("schema:", typeof schema, "rejects:", schema.safeParse(bad).success
  ? "no" : "yes");
console.log("class:", typeof OrderDto, "keeps ref", JSON.stringify(asClass.ref));
console.log("interface and z.output leave nothing to run:", asShape.ref, asType.ref);
