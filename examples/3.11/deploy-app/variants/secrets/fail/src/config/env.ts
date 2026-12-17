// file: examples/3.11/deploy-app/variants/secrets/fail/src/config/env.ts
import { z } from "zod";

const schema = z.object({
  SESSION_SECRET: z.string().min(32),
  PAYMENT_KEY: z.string().startsWith("sk_"),
});

export type Env = z.infer<typeof schema>;

// Throws one Error that names the failing variables, never their values.
export function readEnv(source: Record<string, string | undefined>): Env {
  const result = schema.safeParse(source);
  if (!result.success) {
    const names = result.error.issues.map((issue) => String(issue.path[0]));
    throw new Error(`Invalid environment: ${names.join(", ")}`);
  }
  return result.data;
}
