// file: examples/4.8/config-schema.mts
// One schema over the environment, parsed once into a frozen, typed Config.
import * as z from "zod";

// Digits only: z.coerce.number() would read "" as 0 (Section 1.12.8).
const limit = (min: number, max: number) =>
  z.string().regex(/^\d+$/).transform(Number).pipe(z.number().min(min).max(max));

export const configSchema = z.object({
  PORT: limit(1, 65535).default(3671),
  BODY_LIMIT_BYTES: limit(1, 10_485_760).default(1_048_576),
  LOG_LEVEL: z.enum(["debug", "info", "warn", "error"]).default("info"),
  TRACE: z.stringbool().default(false),
  DATABASE_URL: z.string().min(1),
  API_TOKEN: z.string().min(20),
});

export type Config = Readonly<z.output<typeof configSchema>>;

export class ConfigError extends Error {
  readonly names: readonly string[];
  constructor(names: readonly string[]) {
    super(`invalid configuration: ${names.join(", ")}`);
    this.name = "ConfigError";
    this.names = names;
  }
}

export function loadConfig(env: Record<string, string | undefined>): Config {
  const result = configSchema.safeParse(env);
  if (!result.success) {
    const names = result.error.issues.map((issue) => String(issue.path[0]));
    throw new ConfigError([...new Set(names)]);
  }
  return Object.freeze(result.data);
}
