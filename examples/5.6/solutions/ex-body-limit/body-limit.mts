// file: examples/5.6/solutions/ex-body-limit/body-limit.mts
// Solution of examples/5.6/exercises/ex-body-limit/body-limit.mts.
import { AsyncLocalStorage } from "node:async_hooks";
import { Inject, Injectable, Module } from "@nestjs/common";
import { ConfigModule, registerAs } from "@nestjs/config";
import type { ConfigType } from "@nestjs/config";
import { NestFactory } from "@nestjs/core";
import * as z from "zod";

const box = new AsyncLocalStorage<string>();
export const as = <T,>(tenant: string, fn: () => T): T => box.run(tenant, fn);

const TENANT_ID = /^[a-z][a-z0-9-]{0,31}$/;
const limits = z.object({
  timeoutMs: z.number().int().min(1).max(60_000),
  bodyLimit: z.number().int().min(1).max(10_485_760),
});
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
  @Injectable()
  class TenantSettings {
    readonly cfg: Registry;
    constructor(@Inject(ns.KEY) cfg: Registry) {
      this.cfg = cfg;
    }
    bodyLimit(): number {
      const id = box.getStore(); // peek: a public route has no tenant
      if (id === undefined) return this.cfg.defaults.bodyLimit;
      if (!Object.hasOwn(this.cfg.tenants, id)) throw new Error(`unknown tenant ${id}`);
      return { ...this.cfg.defaults, ...this.cfg.tenants[id] }.bodyLimit;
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
