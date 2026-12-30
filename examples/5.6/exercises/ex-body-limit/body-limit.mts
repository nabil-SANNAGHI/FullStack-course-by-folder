// file: examples/5.6/exercises/ex-body-limit/body-limit.mts
// Exercise: a per-tenant body limit (Section 5.6.9).
import { AsyncLocalStorage } from "node:async_hooks";
import { Inject, Injectable, Module } from "@nestjs/common";
import { ConfigModule, registerAs } from "@nestjs/config";
import type { ConfigType } from "@nestjs/config";
import { NestFactory } from "@nestjs/core";
import * as z from "zod";

const box = new AsyncLocalStorage<string>();
export const as = <T,>(tenant: string, fn: () => T): T => box.run(tenant, fn);

const TENANT_ID = /^[a-z][a-z0-9-]{0,31}$/;
// 1. `bodyLimit` (bytes) is an integer from 1 to 10_485_760 (10 MiB). Add it to
//    `limits`, so that defaults and each tenant's override are validated.
const limits = z.object({ timeoutMs: z.number().int().min(1).max(60_000) });
const registry = z.object({
  defaults: limits,
  tenants: z.record(z.string().regex(TENANT_ID), limits.partial()),
});

function namespace(raw: unknown) {
  return registerAs("tenantSettings", () => {
    const parsed = registry.safeParse(raw);
    if (!parsed.success) {
      const paths = parsed.error.issues.map((issue) => issue.path.join("."));
      throw new Error(`invalid configuration: ${[...new Set(paths)].join(", ")}`);
    }
    return Object.freeze(parsed.data);
  });
}
type Registry = ConfigType<ReturnType<typeof namespace>>;

export function make(raw: unknown) {
  const ns = namespace(raw);
  // 2. `bodyLimit()`: the default when no tenant is in the box (a public route), else
  //    the tenant's value or the default; a tenant that is not in the registry throws
  //    `unknown tenant <id>` (use Object.hasOwn, as Section 5.6.9 does).
  @Injectable()
  class TenantSettings {
    readonly cfg: Registry;
    constructor(@Inject(ns.KEY) cfg: Registry) {
      this.cfg = cfg;
    }
    bodyLimit(): number {
      return 1_048_576;
    }
    // Given: a body of this many bytes is accepted when it fits the limit.
    accepts(bytes: number): boolean {
      return bytes <= this.bodyLimit();
    }
  }
  @Module({
    imports: [ConfigModule.forRoot({ ignoreEnvFile: true, load: [ns] })],
    providers: [TenantSettings],
  })
  class Root {}
  return { Root, TenantSettings };
}

// Given: boots Root, runs `use`, closes.
export async function withSettings<T>(raw: unknown,
  use: (s: { bodyLimit(): number; accepts(n: number): boolean }) => T): Promise<T> {
  const { Root, TenantSettings } = make(raw);
  const app = await NestFactory.createApplicationContext(Root, {
    logger: false,
    abortOnError: false,
  });
  try {
    return use(app.get(TenantSettings));
  } finally {
    await app.close();
  }
}
