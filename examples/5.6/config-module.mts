// file: examples/5.6/config-module.mts
// ConfigModule.forRoot with a validate function (loadConfig of Section 4.8.3), the
// ConfigService calls, a module without isGlobal, a bad value and the two validators.
// Validated values are copied into process.env (Section 5.6.4): the run removes them.
import { Injectable, Module } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { NestFactory } from "@nestjs/core";
import { configSchema, loadConfig } from "../4.8/config-schema.mts";

@Injectable()
class Reader {
  readonly config: ConfigService;
  constructor(config: ConfigService) {
    this.config = config;
  }
}

@Module({ providers: [Reader] })
class Feature {}

// Folds a long message at spaces so that a printed line fits the page (width 80).
function fold(text: string): string {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(" ")) {
    if (line !== "" && line.length + word.length >= 80) {
      lines.push(line);
      line = "";
    }
    line = line === "" ? word : `${line} ${word}`;
  }
  return [...lines, line].map((l) => `  ${l}`).join("\n");
}

const good = {
  DATABASE_URL: "postgres://db/acme",
  API_TOKEN: "t".repeat(24),
  PORT: "3700",
};

function appModule(fixture: Record<string, string>, isGlobal: boolean) {
  @Module({
    imports: [
      ConfigModule.forRoot({
        ignoreEnvFile: true,
        isGlobal,
        validate: (raw) => loadConfig({ ...raw, ...fixture }),
      }),
      Feature,
    ],
  })
  class App {}
  return App;
}

async function boot(
  label: string,
  fixture: Record<string, string>,
  isGlobal: boolean,
  value?: string,
) {
  try {
    const app = await NestFactory.create(appModule(fixture, isGlobal), {
      logger: false,
      abortOnError: false,
    });
    const config = app.get(Reader).config;
    const port = config.get("PORT");
    console.log(`${label}: booted, PORT ${String(port)} (${typeof port})`);
    console.log(`  get("PROT") -> ${String(config.get("PROT"))}`);
    console.log(`  get("PROT", "none") -> ${String(config.get("PROT", "none"))}`);
    try {
      config.getOrThrow("PROT");
    } catch (error) {
      console.log(`  getOrThrow("PROT") -> ${(error as Error).message}`);
    }
    await app.close();
  } catch (error) {
    const e = error as Error;
    console.log(`${label}: ${e.constructor.name}`);
    console.log(fold(e.message.split("\n")[0] ?? ""));
    if (value !== undefined) {
      console.log(`  message holds "${value}": ${e.message.includes(value)}`);
    }
  }
}

try {
  const dynamic = ConfigModule.forRoot({ ignoreEnvFile: true });
  console.log(`forRoot returns a promise: ${dynamic instanceof Promise}`);
  await boot("global", good, true);
  await boot("not global", good, false);
  await boot("short token", { ...good, API_TOKEN: "abc" }, true, "abc");
  try {
    @Module({
      imports: [ConfigModule.forRoot({
        ignoreEnvFile: true, validate: (raw) => raw, validationSchema: configSchema,
      })],
    })
    class Both {}
    await NestFactory.create(Both, { logger: false, abortOnError: false });
  } catch (error) {
    console.log("validate and validationSchema:");
    console.log(fold((error as Error).message));
  }
} finally {
  for (const key of Object.keys(configSchema.shape)) delete process.env[key];
}
