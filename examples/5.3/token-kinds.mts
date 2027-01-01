// file: examples/5.3/token-kinds.mts
import "reflect-metadata";
import { Inject, Injectable, Module, Optional } from "@nestjs/common";
import type { Provider } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";

@Injectable()
class Report {
  readonly audit: unknown;

  constructor(@Optional() @Inject("AUDIT") audit?: unknown) {
    this.audit = audit;
  }
}

async function boot(providers: Provider[]) {
  @Module({ providers })
  class AppModule {}
  return NestFactory.create(AppModule, { logger: false, abortOnError: false });
}

const absent = await boot([Report]);
console.log("optional, absent :", absent.get(Report).audit);
const present = await boot([{ provide: "AUDIT", useValue: "audit log" }, Report]);
console.log("optional, present:", present.get(Report).audit);

const symA: symbol = Symbol("CACHE");
const symB: symbol = Symbol("CACHE");
const strings = await boot([
  { provide: "CACHE", useValue: "from lib A" },
  { provide: "CACHE", useValue: "from lib B" },
]);
console.log("string tokens    :", strings.get<string>("CACHE"));
const symbols = await boot([
  { provide: symA, useValue: "from lib A" },
  { provide: symB, useValue: "from lib B" },
]);
console.log("symbol tokens    :", symbols.get<string>(symA), "|",
  symbols.get<string>(symB));
console.log("Symbol(x) equals Symbol(x):", symA === symB);
console.log("Symbol.for(x) equals Symbol.for(x):",
  Symbol.for("CACHE") === Symbol.for("CACHE"));
await Promise.all([absent.close(), present.close(), strings.close(), symbols.close()]);
