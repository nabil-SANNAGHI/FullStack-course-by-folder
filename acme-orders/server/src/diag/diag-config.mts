// file: acme-orders/server/src/diag/diag-config.mts
// The diagnostics endpoint's configuration (Section 4.10.11): a second schema, read like
// config.mts (Section 4.8.3) and failing with the same ConfigError. Off by default. It
// has no default snapshot folder: a fixed name in the shared temp folder could be made
// by another user first, so an enabled endpoint must be told where snapshots go.
import * as z from "zod";
import { ConfigError } from "../config.mts";

// The same helper as config.mts (not exported there): digits only, within bounds.
function limit(min: number, max: number) {
  return z.string().regex(/^\d+$/).transform(Number).pipe(z.number().min(min).max(max));
}

export const MIN_TOKEN_LENGTH = 20;

export const diagSchema = z
  .object({
    DIAG_ENABLED: z.enum(["true", "false"]).transform((v) => v === "true").default(false),
    DIAG_PORT: limit(0, 65_535).default(3672), // 0: any free port (tests, demos)
    DIAG_TOKEN: z.string().optional(), // a secret: no default
    SNAPSHOT_DIR: z.string().min(1).optional(), // no default: see the header
    SNAPSHOT_MAX_FILES: limit(1, 20).default(3),
    SNAPSHOT_MIN_INTERVAL_MS: limit(0, 86_400_000).default(600_000),
    SNAPSHOT_MAX_HEAP_MB: limit(1, 16_384).default(512),
  })
  .refine((v) => !v.DIAG_ENABLED || (v.DIAG_TOKEN?.length ?? 0) >= MIN_TOKEN_LENGTH, {
    path: ["DIAG_TOKEN"],
    error: "required when DIAG_ENABLED is true",
  })
  .refine((v) => v.SNAPSHOT_DIR !== undefined || !v.DIAG_ENABLED, {
    path: ["SNAPSHOT_DIR"],
    error: "required when DIAG_ENABLED is true",
  });

export type DiagConfig = Readonly<z.output<typeof diagSchema>>;

export function loadDiagConfig(
  env: Readonly<Record<string, string | undefined>>,
): DiagConfig {
  const set = Object.entries(env).filter(([, value]) => value !== undefined);
  const result = diagSchema.safeParse(Object.fromEntries(set));
  if (!result.success) {
    // Only the path of an issue is used: its message could hold the value.
    throw new ConfigError(result.error.issues.map((issue) => String(issue.path[0])));
  }
  return Object.freeze(result.data);
}

// For a start-up log line: every setting, the token hidden.
export function describeDiagConfig(
  config: DiagConfig,
): Record<string, string | number | boolean> {
  const token = config.DIAG_TOKEN === undefined ? "unset" : "[redacted]";
  return { ...config, DIAG_TOKEN: token };
}
