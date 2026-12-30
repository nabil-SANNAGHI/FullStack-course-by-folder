// file: acme-orders/api-nest/test/serve-variant.mts
// A measuring server, not a test (Section 5.6.12): the whole lab application, over a
// store in memory, as it is built ("lab": the tenant lives in AsyncLocalStorage) or with
// the Scope.REQUEST enhancers of scoped-fixture.mts above a chain of N classes
// ("request-N"). examples/5.6/lab-b-scope-cost.mts starts it as a child process:
//   node api-nest/dist/api-nest/test/serve-variant.mjs <lab|request-N> [port]
// It prints "listening <port>" and runs until it is stopped. Port 0 picks a free one.
import { Readable } from "node:stream";
import { Module, Scope } from "@nestjs/common";
import type { Type } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "../src/app.module.mts";
import { createLogger } from "../../server/src/log/logger.mts";
import { TOKEN, memoryStore } from "./helpers.mts";
import { chain, enhancers } from "./scoped-fixture.mts";

const [variant = "lab", portText = "0"] = process.argv.slice(2);
const links = /^request-(\d+)$/.exec(variant)?.[1];
if (variant !== "lab" && links === undefined) {
  console.error("usage: serve-variant.mjs <lab|request-N> [port]");
  process.exit(2);
}

const app = AppModule.register({
  env: { API_TOKEN: TOKEN },
  logger: createLogger({ sink: () => {} }), // no rows: the loop is long
  store: memoryStore(),
  exportLines: () => Readable.from([]),
});
let root: Type<unknown>;
if (links === undefined) {
  @Module({ imports: [app] })
  class Lab {}
  root = Lab;
} else {
  const { top, providers } = chain(Number(links));
  @Module({ imports: [app], providers: [...providers, ...enhancers(Scope.REQUEST, top)] })
  class Scoped {}
  root = Scoped;
}
const nest = await NestFactory.create(root, { logger: false, abortOnError: false });
await nest.listen(Number(portText), "127.0.0.1");
const address = nest.getHttpServer().address() as { port: number };
console.log(`listening ${address.port}`);
