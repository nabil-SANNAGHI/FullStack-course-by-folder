// file: examples/5.6/solutions/ex-tenant-id/tenant-id.mts
// Solution of examples/5.6/exercises/ex-tenant-id/tenant-id.mts.
import { Module } from "@nestjs/common";
import { ConfigModule, registerAs } from "@nestjs/config";
import { NestFactory } from "@nestjs/core";
import * as z from "zod";

export const TENANT_ID = /^[a-z][a-z0-9-]{0,31}$/;
export type Raw = Record<string, string | undefined>;

const schema = z.object({ TENANT_ID: z.string().regex(TENANT_ID) });

export function tenantNamespace(raw: Raw) {
  return registerAs("tenant", () => {
    const parsed = schema.safeParse(raw);
    if (!parsed.success) {
      const paths = parsed.error.issues.map((issue) => issue.path.join("."));
      throw new Error(`invalid configuration: ${[...new Set(paths)].join(", ")}`);
    }
    return Object.freeze({ id: parsed.data.TENANT_ID });
  });
}

// Given: boots an app that loads the namespace and returns what it holds.
export async function boot(raw: Raw): Promise<{ readonly id: string }> {
  const namespace = tenantNamespace(raw);
  @Module({ imports: [ConfigModule.forRoot({ ignoreEnvFile: true, load: [namespace] })] })
  class Root {}
  const app = await NestFactory.createApplicationContext(Root, {
    logger: false,
    abortOnError: false,
  });
  try {
    return app.get<{ readonly id: string }>(namespace.KEY);
  } finally {
    await app.close();
  }
}
