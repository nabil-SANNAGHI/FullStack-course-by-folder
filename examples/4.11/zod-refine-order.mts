// file: examples/4.11/zod-refine-order.mts
// Does a zod object's .refine() run after a field has failed? Two bad inputs: a value
// outside its bounds and a value that is not digits. The issue paths are printed.
import * as z from "zod";

function limit(min: number, max: number) {
  return z.string().regex(/^\d+$/).transform(Number).pipe(z.number().min(min).max(max));
}
const schema = z
  .object({
    SHUTDOWN_TIMEOUT_MS: limit(1, 600_000).default(10_000),
    READINESS_GRACE_MS: limit(0, 120_000).default(5_000),
  })
  .refine((v) => v.READINESS_GRACE_MS < v.SHUTDOWN_TIMEOUT_MS, {
    path: ["READINESS_GRACE_MS"],
    error: "must be below SHUTDOWN_TIMEOUT_MS",
  });

for (const input of [{ SHUTDOWN_TIMEOUT_MS: "0" }, { SHUTDOWN_TIMEOUT_MS: "12s" }]) {
  const result = schema.safeParse(input);
  const paths = result.success ? "none" : result.error.issues.map((i) => i.path[0]);
  console.log(`${JSON.stringify(input)} -> issues at ${String(paths)}`);
}
