// file: examples/5.6/config-refuse.mts
// The refusal of serve-nest.mts in miniature: a ConfigError thrown while the module
// graph is built reaches the caller as the original class, and the process exits with 2
// (Section 4.8.10). Nothing is listened on; nothing is written to process.env.
import { writeSync } from "node:fs";
import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { NestFactory } from "@nestjs/core";
import { ConfigError, loadConfig } from "../4.8/config-schema.mts";

const EXIT_CONFIG = 2;
const env = { DATABASE_URL: "postgres://db/acme", API_TOKEN: "abc" };

@Module({
  imports: [
    ConfigModule.forRoot({ ignoreEnvFile: true, validate: () => loadConfig(env) }),
  ],
})
class Root {}

try {
  await NestFactory.create(Root, { logger: false, abortOnError: false });
  console.log("booted");
} catch (error) {
  if (!(error instanceof ConfigError)) throw error;
  writeSync(2, `${error.message}\n`);
  process.exitCode = EXIT_CONFIG;
}
