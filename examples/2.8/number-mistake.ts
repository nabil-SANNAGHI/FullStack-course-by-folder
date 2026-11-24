// file: examples/2.8/number-mistake.ts
import { z } from "zod";

const wrong = z.object({ quantity: z.number().int().min(1) }); // the mistake
const fixed = z.object({ quantity: z.coerce.number().int().min(1) });

for (const typed of ["3", ""]) {
  const formData = new FormData();
  formData.set("quantity", typed);
  console.log("formData:", [...formData]); // diagnosis: every value is a string
  for (const [name, schema] of [["z.number()", wrong], ["z.coerce", fixed]] as const) {
    const result = schema.safeParse(Object.fromEntries(formData));
    const issue = result.error?.issues[0];
    console.log(`  ${name}: ${issue ? issue.message : JSON.stringify(result.data)}`);
  }
}
