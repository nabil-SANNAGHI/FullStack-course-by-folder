// file: acme-orders/server/src/config.mts
// The server's configuration (Section 4.8.3): one schema over the environment, read
// once at start into a frozen Config. A bad value stops the start and names the
// variable, never the value.
import { parseEnv } from "node:util";
import * as z from "zod";

// Digits only: z.coerce.number() would read "" as 0 (Section 1.12.8).
function limit(min: number, max: number) {
  return z.string().regex(/^\d+$/).transform(Number).pipe(z.number().min(min).max(max));
}

const HOUR_MS = 3_600_000;

export const configSchema = z.object({
  PORT: limit(1, 65_535).default(3671),
  DATA_DIR: z.string().min(1).default(".dev-orders"),
  BODY_LIMIT_BYTES: limit(1, 10_485_760).default(1_048_576),
  HEADERS_TIMEOUT_MS: limit(1, HOUR_MS).default(60_000),
  REQUEST_TIMEOUT_MS: limit(1, HOUR_MS).default(300_000),
  KEEP_ALIVE_TIMEOUT_MS: limit(1, HOUR_MS).default(5_000),
  CHECK_INTERVAL_MS: limit(1, HOUR_MS).default(30_000),
  LOG_LEVEL: z.enum(["debug", "info", "warn", "error"]).default("info"),
  API_TOKEN: z.string().min(20), // a secret: no default
});

export type Config = Readonly<z.output<typeof configSchema>>;

// Settings whose values never appear in output (Section 4.8.7).
export const SECRET_NAMES = ["API_TOKEN"] as const satisfies readonly (keyof Config)[];

export class ConfigError extends Error {
  readonly names: readonly string[];
  constructor(names: readonly string[]) {
    super(`invalid configuration: ${names.join(", ")}`);
    this.name = "ConfigError";
    this.names = names;
  }
}

// The environment beats a file: a variable already set is not overwritten by it
// (Section 4.8.2). `fileText` is the content of a .env file, if the caller read one.
// A key whose value is undefined counts as not set, so it does not hide the file's.
export function loadConfig(
  env: Readonly<Record<string, string | undefined>>,
  fileText = "",
): Config {
  const set = Object.entries(env).filter(([, value]) => value !== undefined);
  const merged = { ...parseEnv(fileText), ...Object.fromEntries(set) };
  const result = configSchema.safeParse(merged);
  if (!result.success) {
    // An issue holds the rule and the path, not the value: only the path is used.
    throw new ConfigError(result.error.issues.map((issue) => String(issue.path[0])));
  }
  return Object.freeze(result.data);
}

// For a start-up log line: every setting, with the secrets hidden.
export function describeConfig(config: Config): Record<string, string | number> {
  const secrets: readonly string[] = SECRET_NAMES;
  return Object.fromEntries(
    Object.entries(config).map(([name, value]) => [
      name,
      secrets.includes(name) ? "[redacted]" : value,
    ]),
  );
}
