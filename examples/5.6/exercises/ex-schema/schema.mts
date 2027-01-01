// file: examples/5.6/exercises/ex-schema/schema.mts
// Exercise: validationSchema instead of a validate function (Sections 5.6.2, 5.6.4).
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { Module } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { NestFactory } from "@nestjs/core";
import * as z from "zod";

export const schema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535),
  API_TOKEN: z.string().min(16),
});

// 1. Replace the `validate` function below by `validationSchema: schema`, so that the
//    schema alone decides. A bad PORT or a short token fails the boot, the message
//    names the keys and never a value, and PORT arrives as a number.
export function configModule(file: string) {
  void schema;
  return ConfigModule.forRoot({ envFilePath: file, validate: (raw) => raw });
}

// Given: writes the lines to a temporary env file, boots, reads PORT, and puts
// process.env back as it was (the module copies validated keys into it, Section 5.6.4).
export async function bootWith(lines: string[]): Promise<unknown> {
  const before = { ...process.env };
  const dir = await mkdtemp(path.join(tmpdir(), "schema-"));
  const file = path.join(dir, "app.env");
  await writeFile(file, lines.join("\n"));
  @Module({ imports: [configModule(file)] })
  class Root {}
  try {
    const app = await NestFactory.createApplicationContext(Root, {
      logger: false,
      abortOnError: false,
    });
    try {
      return app.get(ConfigService).get("PORT");
    } finally {
      await app.close();
    }
  } finally {
    for (const key of Object.keys(process.env)) {
      if (!(key in before)) delete process.env[key];
    }
    Object.assign(process.env, before);
    await rm(dir, { recursive: true, force: true });
  }
}
