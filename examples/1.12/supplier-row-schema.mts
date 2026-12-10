// file: examples/1.12/supplier-row-schema.mts
// The supplier row of examples/1.12/supplier-row-guard.mts, checked by a Zod schema.
import * as z from "zod";

const supplierRow = z.object({ sku: z.string().min(1), quantity: z.int() });
type SupplierRow = z.infer<typeof supplierRow>; // the type comes from the schema

function parseRow(text: string): SupplierRow | z.ZodError {
  const result = supplierRow.safeParse(JSON.parse(text));
  return result.success ? result.data : result.error;
}

const texts = ['{"sku":"pen","quantity":12}', '{"sku":"","quantity":"12","x":1}', "7"];
for (const text of texts) {
  const parsed = parseRow(text);
  if (parsed instanceof z.ZodError) {
    for (const { code, path, message } of parsed.issues) {
      console.log(`${code} at [${path.join(",")}]: ${message}`);
    }
  } else {
    console.log(JSON.stringify(parsed));
  }
}
