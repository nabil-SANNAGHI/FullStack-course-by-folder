// file: examples/5.6/layers.mts
// The layers ConfigModule implements: a file under the real environment, override,
// expandVariables, a missing file, and what process.env keeps after app.close().
// It sets process.env keys and puts the original environment back in `finally`.
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { Module } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { NestFactory } from "@nestjs/core";

type Options = NonNullable<Parameters<typeof ConfigModule.forRoot>[0]>;

const before = { ...process.env };
const dir = await mkdtemp(path.join(tmpdir(), "layers-"));
const file = path.join(dir, "app.env");
await writeFile(file, [
  "HOST=localhost",
  "PORT=3000",
  "URL=http://${HOST}:${PORT}",
  "PLAIN=$HOST",
  "KEEP=price-$5",
].join("\n"));

function restore(): void {
  for (const key of Object.keys(process.env)) {
    if (!(key in before)) delete process.env[key];
  }
  Object.assign(process.env, before);
}

async function read(label: string, options: Options, keys: string[]): Promise<void> {
  @Module({ imports: [ConfigModule.forRoot({ envFilePath: file, ...options })] })
  class Root {}
  const app = await NestFactory.create(Root, { logger: false, abortOnError: false });
  const config = app.get(ConfigService);
  console.log(`${label}: ${keys.map((k) => `${k}=${String(config.get(k))}`).join(" ")}`);
  await app.close();
  if (keys.includes("LEAK")) console.log(`  after close: ${String(process.env["LEAK"])}`);
  restore();
}

try {
  await read("no expandVariables", {}, ["URL", "PLAIN"]);
  await read("expandVariables", { expandVariables: true }, ["URL", "PLAIN", "KEEP"]);
  process.env["PORT"] = "9999";
  await read("real PORT=9999", { expandVariables: true }, ["PORT", "URL"]);
  process.env["PORT"] = "9999";
  await read("override: true", { override: true, expandVariables: true }, ["PORT"]);
  await read("missing file", { envFilePath: path.join(dir, "nope.env") }, ["HOST"]);
  const validate = (): Record<string, unknown> => ({ LEAK: "set-by-validate" });
  await read("validate", { ignoreEnvFile: true, validate }, ["LEAK"]);
  process.env["ONLY_IN_PROCESS_ENV"] = "yes";
  const load = [() => ({ own: 1 })];
  await read("fallback", { ignoreEnvFile: true, load }, ["ONLY_IN_PROCESS_ENV"]);
  const skip = { ignoreEnvFile: true, skipProcessEnv: true, load };
  await read("skipProcessEnv", skip, ["ONLY_IN_PROCESS_ENV", "own"]);
  await read("skip + validate", { ...skip, validate }, ["LEAK"]);
  const closure = [validate];
  await read("skip + load closure", { ...skip, load: closure }, ["LEAK"]);
} finally {
  restore();
  await rm(dir, { recursive: true, force: true });
}
