import { z } from "zod";

// The two secrets matter only where real traffic arrives, so they are required when
// APP_ENV is "production" and optional otherwise.
const schema = z
  .object({
    APP_ENV: z.enum(["development", "production"]).default("development"),
    SESSION_SECRET: z.string().min(32).optional(),
    PAYMENT_KEY: z.string().startsWith("sk_").optional(),
  })
  .superRefine((env, ctx) => {
    if (env.APP_ENV !== "production") return;
    for (const name of ["SESSION_SECRET", "PAYMENT_KEY"] as const) {
      if (env[name] === undefined) {
        ctx.addIssue({ code: "custom", path: [name], message: "required" });
      }
    }
  });

export type Env = z.infer<typeof schema>;

// Throws one Error that names the failing variables, never their values. A value that
// is present but invalid (a short secret) is checked in every environment.
export function readEnv(source: Record<string, string | undefined>): Env {
  const result = schema.safeParse(source);
  if (!result.success) {
    const names = new Set(result.error.issues.map((issue) => String(issue.path[0])));
    throw new Error(`Invalid environment: ${[...names].join(", ")}`);
  }
  return result.data;
}
