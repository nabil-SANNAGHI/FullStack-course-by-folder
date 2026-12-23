// file: acme-orders/server/src/shutdown/shutdown-config.mts
// The shutdown settings (Section 4.11.11): a second schema, read like config.mts
// (Section 4.8.3) and failing with the same ConfigError, which names variables and
// never prints a value. config.mts is closed and its test compares the whole result.
import * as z from "zod";
import { ConfigError } from "../config.mts";

// The same helper as config.mts (not exported there): digits only, within bounds.
function limit(min: number, max: number) {
  return z.string().regex(/^\d+$/).transform(Number).pipe(z.number().min(min).max(max));
}

export const shutdownSchema = z.object({
  // One deadline for the whole shutdown, the grace step included (Section 4.11.4).
  SHUTDOWN_TIMEOUT_MS: limit(1, 600_000).default(10_000),
  // How long the service answers 503 on /readyz before it drains (Section 4.11.6).
  READINESS_GRACE_MS: limit(0, 120_000).default(5_000),
});

export type ShutdownConfig = Readonly<z.output<typeof shutdownSchema>>;

export function loadShutdownConfig(
  env: Readonly<Record<string, string | undefined>>,
): ShutdownConfig {
  const set = Object.entries(env).filter(([, value]) => value !== undefined);
  const result = shutdownSchema.safeParse(Object.fromEntries(set));
  if (!result.success) {
    // Only the path of an issue is used: its message could hold the value.
    throw new ConfigError(result.error.issues.map((issue) => String(issue.path[0])));
  }
  // Not a zod refine: zod 4 ran one after a field had failed (observed here), which
  // added a second, misleading name. Here both fields are known to be good numbers.
  if (result.data.READINESS_GRACE_MS >= result.data.SHUTDOWN_TIMEOUT_MS) {
    throw new ConfigError(["READINESS_GRACE_MS"]);
  }
  return Object.freeze(result.data);
}
