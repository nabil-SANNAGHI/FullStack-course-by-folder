// file: examples/5.6/exercises/ex-tenant-id/tenant-id.mts
// Exercise: a namespace that validates the tenant id at boot (Sections 5.6.3, 5.6.9).
import { Module } from "@nestjs/common";
import { ConfigModule, registerAs } from "@nestjs/config";
import { NestFactory } from "@nestjs/core";
import * as z from "zod";

export const TENANT_ID = /^[a-z][a-z0-9-]{0,31}$/;
export type Raw = Record<string, string | undefined>;

// 1. Validate `raw` with a Zod schema (use TENANT_ID on the key TENANT_ID). A bad or
//    missing id must make the boot fail with the message
//    `invalid configuration: TENANT_ID` (the key, never the value), and a good one
//    must give a frozen { id } object.
export function tenantNamespace(raw: Raw) {
  void z;
  return registerAs("tenant", () => ({ id: raw["TENANT_ID"] ?? "" }));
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
