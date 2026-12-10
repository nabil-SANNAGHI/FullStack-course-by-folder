// file: examples/1.12/clinic-coerce-boolean.mts
import * as z from "zod";

const coerced = z.coerce.boolean(); // Boolean(input): every non-empty string is true
const text = z.stringbool(); // understands the words "true" and "false"

for (const input of ["true", "false", "0", ""]) {
  console.log(JSON.stringify(input), coerced.parse(input), text.safeParse(input).data);
}
