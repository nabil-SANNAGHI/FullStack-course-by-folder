// file: examples/5.6/register-as.mts
// A configuration namespace made with registerAs and injected by its KEY (typed with
// ConfigType), the factory's call count, forFeature, a namespace nobody loaded, the
// shared mutable object and its Object.freeze fix, and a dotted tenant id.
// Nothing is read from or written to process.env.
import { Inject, Injectable, Module } from "@nestjs/common";
import { ConfigModule, ConfigService, registerAs } from "@nestjs/config";
import type { ConfigType } from "@nestjs/config";
import { NestFactory } from "@nestjs/core";

const http = registerAs("http", () => ({ port: 3671, bodyLimit: 1_048_576 }));
const sealed = registerAs("sealed", () => Object.freeze({ port: 3671 }));
const tenants = registerAs("tenants", () => ({
  "t-acme": { currency: "EUR" },
  "acme.corp": { currency: "GBP" },
}));
let calls = 0;
const counted = registerAs("counted", () => ({ n: (calls += 1) }));

@Injectable()
class First {
  readonly http: ConfigType<typeof http>;
  constructor(@Inject(http.KEY) cfg: ConfigType<typeof http>) {
    this.http = cfg;
  }
}
@Injectable()
class Second {
  readonly http: ConfigType<typeof http>;
  constructor(@Inject(http.KEY) cfg: ConfigType<typeof http>) {
    this.http = cfg;
  }
}
@Injectable()
class Sealed {
  readonly cfg: ConfigType<typeof sealed>;
  constructor(@Inject(sealed.KEY) cfg: ConfigType<typeof sealed>) {
    this.cfg = cfg;
  }
}
@Injectable()
class Reader {
  readonly config: ConfigService;
  constructor(config: ConfigService) {
    this.config = config;
  }
}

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

const quiet = { logger: false, abortOnError: false } as const;

@Module({
  imports: [ConfigModule.forRoot({
    ignoreEnvFile: true,
    isGlobal: true,
    load: [http, sealed, tenants, counted],
  })],
  providers: [First, Second, Sealed, Reader],
})
class Root {}

const app = await NestFactory.create(Root, quiet);
try {
  const first = app.get(First);
  const second = app.get(Second);
  const { config } = app.get(Reader);
  console.log("== A: typed injection by KEY");
  console.log(`http.KEY: ${String(http.KEY)}`);
  console.log(`port: ${first.http.port} (${typeof first.http.port})`);
  const loose = config.get("http.port"); // typed any: a misuse compiles
  try {
    console.log(loose.toUpperCase());
  } catch (error) {
    console.log(`misuse of get("http.port"): ${(error as Error).message}`);
  }
  console.log("== B: how often the factory runs");
  config.get("counted");
  config.get("counted");
  console.log(`factory calls after boot and two reads: ${calls}`);
  console.log("== C: the object is shared and not frozen");
  first.http.port = 9999;
  console.log(`second sees port: ${second.http.port}`);
  console.log(`frozen: ${Object.isFrozen(first.http)}`);
  try {
    (app.get(Sealed).cfg as { port: number }).port = 1;
  } catch (error) {
    console.log(`frozen factory result: ${(error as Error).constructor.name}`);
  }
  console.log("== D: a dotted tenant id");
  console.log(`get("tenants.t-acme.currency"): ${config.get("tenants.t-acme.currency")}`);
  const dotted = config.get("tenants.acme.corp.currency");
  console.log(`get("tenants.acme.corp.currency"): ${dotted}`);
  const registry = config.get<Record<string, { currency: string }>>("tenants");
  console.log(`get("tenants")["acme.corp"]: ${registry?.["acme.corp"]?.currency}`);
} finally {
  await app.close();
}

console.log("== E: forFeature in a module that is not global");
@Module({ imports: [ConfigModule.forFeature(http)], providers: [First] })
class Feature {}
@Module({ imports: [ConfigModule.forRoot({ ignoreEnvFile: true }), Feature] })
class WithFeature {}
const feature = await NestFactory.create(WithFeature, quiet);
try {
  console.log(`port: ${feature.select(Feature).get(First).http.port}`);
} finally {
  await feature.close();
}

console.log("== F: a namespace that no module loaded");
@Module({ imports: [ConfigModule.forRoot({ ignoreEnvFile: true, isGlobal: true })],
  providers: [First], })
class Missing {}
try {
  await NestFactory.create(Missing, quiet);
  console.log("booted");
} catch (error) {
  console.log(fold((error as Error).message.split("\n")[0] ?? ""));
}
