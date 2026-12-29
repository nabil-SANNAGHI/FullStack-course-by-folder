// file: examples/5.2/query-coerce.mts
import * as z from "zod";

const coerced = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
const checked = z.object({
  limit: z
    .string()
    .regex(/^\d{1,3}$/)
    .transform(Number)
    .pipe(z.int().min(1).max(100))
    .default(20),
});

function show(schema: z.ZodType, input: Record<string, unknown>): string {
  const result = schema.safeParse(input);
  if (result.success) return `ok ${JSON.stringify(result.data)}`;
  return `rejected ${result.error.issues[0]?.code ?? "?"}`;
}

const inputs: [string, unknown][] = [
  ["(missing)", undefined],
  ["5", "5"],
  ["007", "007"],
  ["empty", ""],
  ["abc", "abc"],
  ["0x10", "0x10"],
  ["1e2", "1e2"],
  ["' 7 '", " 7 "],
  ["10.5", "10.5"],
  ["101", "101"],
  ["1 and 2", ["1", "2"]],
];
console.log("input      z.coerce.number()             regex, transform, pipe");
for (const [label, value] of inputs) {
  const input = value === undefined ? {} : { limit: value };
  const left = show(coerced, input).padEnd(30);
  console.log(`${label.padEnd(10)} ${left}${show(checked, input)}`);
}

const wire = { limit: "5", extra: "x" };
console.log("z.object       ", show(z.object({ limit: z.string() }), wire));
console.log("z.strictObject ", show(z.strictObject({ limit: z.string() }), wire));
