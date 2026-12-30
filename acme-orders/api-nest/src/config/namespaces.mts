// file: acme-orders/api-nest/src/config/namespaces.mts
// The configuration of the Nest app as three @nestjs/config namespaces. Each is a
// factory over the environment the host passes in (never process.env), so a test builds
// its own; a bad value throws the Part 04 ConfigError at boot (Section 4.8.3).
import { registerAs } from "@nestjs/config";
import * as z from "zod";
import { ConfigError, loadConfig } from "../../../server/src/config.mts";
import type { Config } from "../../../server/src/config.mts";

export type Env = Readonly<Record<string, string | undefined>>;

// A tenant id becomes a key prefix and a log field: letters, digits, hyphen, no dot
// (a dotted key breaks ConfigService paths) and no colon (the prefix separator).
export const TENANT_ID = /^[a-z][a-z0-9-]{0,31}$/;

const settings = z.object({ timeoutMs: z.number().int().min(1).max(60_000) });
const tenantsSchema = z.object({
  tenants: z.record(z.string().regex(TENANT_ID), settings.partial().strict()),
});
export type TenantSettingsMap = z.output<typeof tenantsSchema>["tenants"];

const DEFAULT_TENANTS = { tenants: { "t-acme": {}, "t-globex": { timeoutMs: 25_000 } } };

function digits(min: number, max: number) {
  return z.string().regex(/^\d+$/).transform(Number).pipe(z.number().min(min).max(max));
}
const nestSchema = z.object({
  HANDLER_TIMEOUT_MS: digits(1, 60_000).default(10_000),
});

function parse<T extends z.ZodType>(schema: T, raw: unknown): z.output<T> {
  const result = schema.safeParse(raw);
  if (!result.success) {
    throw new ConfigError(result.error.issues.map((i) => i.path.map(String).join(".")));
  }
  return result.data;
}

// Malformed JSON is a ConfigError too: it names the key and forwards nothing of the text.
function readTenants(text: string | undefined): unknown {
  if (text === undefined) return DEFAULT_TENANTS;
  try {
    return JSON.parse(text);
  } catch {
    throw new ConfigError(["TENANTS_JSON"]);
  }
}

export function namespaces(env: Env) {
  const core = registerAs("core", (): Config => loadConfig(env));
  const nest = registerAs("nest", () => {
    const { HANDLER_TIMEOUT_MS } = parse(nestSchema, env);
    return Object.freeze({ handlerTimeoutMs: HANDLER_TIMEOUT_MS });
  });
  const tenants = registerAs("tenants", () => {
    return Object.freeze(parse(tenantsSchema, readTenants(env["TENANTS_JSON"])));
  });
  return [core, nest, tenants] as const;
}
