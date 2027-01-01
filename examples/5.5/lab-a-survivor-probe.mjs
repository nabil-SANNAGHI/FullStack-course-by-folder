// file: examples/5.5/lab-a-survivor-probe.mjs
// NOTE (Section 5.5.12): after Lab B the live tree is Lab B's, so this no longer
// reproduces the saved Lab A output; those files are the record of the Lab A tree.
// The inputs that probe-lab-a-survivors.sh runs against the compiled application of a
// scratch copy (SCRATCH, the folder that holds api-nest/dist) and prints as `name: value`
// lines: one line per observation, so a mutant that behaves like the original prints the
// same lines. Run with `node --enable-source-maps`. Each observation is an input that
// the 13 tests of the pipeline do not use: a query with two bad fields, a scheme with
// a colon, a shopper on the export, a bad %-escape, a guard replaced with
// overrideProvider, the table of stub tokens, the fields of a log row, the status and
// code of values that the error mapping has never been given, and the metadata that
// the decorators write.
import { mkdtempSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { Readable } from "node:stream";
import path from "node:path";
import { pathToFileURL } from "node:url";

const scratch = process.env.SCRATCH;
const require = createRequire(path.join(scratch, "package.json"));
require("reflect-metadata");
const { Test } = require("@nestjs/testing");
const { Reflector } = require("@nestjs/core");
const { BadRequestException, HttpException, NotFoundException } = require("@nestjs/common");
const load = (file) => import(pathToFileURL(path.join(scratch, "api-nest/dist/api-nest", file)));
const { AppModule } = await load("src/app.module.mjs");
const { AppExceptionFilter } = await load("src/pipeline/app-exception.filter.mjs");
const { LoggingInterceptor } = await load("src/pipeline/logging.interceptor.mjs");
const { MethodNotAllowed } = await load("src/pipeline/method-not-allowed.mjs");
const { TimeoutInterceptor } = await load("src/pipeline/timeout.interceptor.mjs");
const { BearerGuard } = await load("src/auth/bearer.guard.mjs");
const { Roles } = await load("src/auth/metadata.mjs");
const { STUB_TOKENS } = await load("src/auth/stub-session.mjs");
const { HealthController } = await load("src/health/health.controller.mjs");
const { OrdersController } = await load("src/orders/orders.controller.mjs");
const { listQuery } = await load("src/orders/orders.dto.mjs");
const { ContractPipe } = await load("src/pipeline/contract-pipe.mjs");
const { toKnownNestError } = await load("src/pipeline/known-error.mjs");
const { HANDLER_TIMEOUT_MS } = await load("src/tokens.mjs");
const { createLogger } = await load("../server/src/log/logger.mjs");
const { mapError } = await load("../server/src/http/error-handler.mjs");

const say = (name, value) => console.log(`${name}: ${value}`);
const dir = mkdtempSync(path.join(tmpdir(), "survivor-"));
const env = { API_TOKEN: "a-test-token-of-20-chars-or-more", DATA_DIR: dir };
const memoryStore = () => {
  const orders = new Map();
  return { size: 0, logSize: 0, repairedTail: false, get: (ref) => orders.get(ref),
    put: async (next) => void orders.set(next.ref, next), compact: async () => {},
    close: async () => {}, [Symbol.asyncDispose]: async () => {} };
};

async function start(override, store = memoryStore(), deadline) {
  const rows = [];
  const logger = createLogger({ sink: (line) => void rows.push(JSON.parse(line)) });
  let builder = Test.createTestingModule({
    imports: [AppModule.register({ env, logger, store,
      exportLines: () => Readable.from([]) })],
  });
  if (deadline !== undefined) builder = builder.overrideProvider(HANDLER_TIMEOUT_MS).useValue(deadline);
  if (override) builder = builder.overrideProvider(BearerGuard).useValue(override);
  const moduleRef = await builder.compile();
  const app = moduleRef.createNestApplication({ logger: false });
  await app.listen(0, "127.0.0.1");
  const base = `http://127.0.0.1:${app.getHttpServer().address().port}`;
  return { app, moduleRef, rows, base };
}
const get = (base, url, token) => fetch(`${base}${url}`,
  { headers: token === undefined ? {} : { authorization: token } });

try {
  // 1. a query with two bad fields: how the messages are joined, and how many there are
  {
    const pipe = new ContractPipe();
    const refusal = await pipe.transform({ limit: "0", cursor: "!!" },
      { type: "query", schema: listQuery }).catch((error) => error.getResponse());
    const { code, message } = refusal.error;
    say("two bad fields", `${code} ${message.split(/; |, /).length} message(s), joined by ` +
      `${/; /.test(message) ? "semicolon" : "comma"}`);
  }
  // 2. the guard against inputs the tests do not send, and a shopper on the export
  {
    const { app, base, rows, moduleRef } = await start();
    for (const token of ["Basic: tok-ana", "bearer tok-ana", "Bearer tok-ana "]) {
      say(`GET with "${token}"`, (await get(base, "/orders/PO-1", token)).status);
    }
    say("allow header on a 401", (await get(base, "/orders/PO-1")).headers.get("allow"));
    say("shopper on the export", (await get(base, "/orders/export", "Bearer tok-bo")).status);
    say("staff on the export", (await get(base, "/orders/export", "Bearer tok-ana")).status);
    const bad = await get(base, "/orders/%E0%A4%A", "Bearer tok-ana");
    say("bad %-escape", `${bad.status} ${(await bad.json()).error.code}`);
    rows.length = 0;
    await get(base, "/orders/PO-1", "Bearer nope");
    const rejected = rows.find((row) => row.msg === "request rejected");
    say("rejected row", `tenantId ${rejected?.tenantId} fields ${Object.keys(rejected ?? {}).sort()}`
      .replace(/time,|pid,/g, ""));
    rows.length = 0;
    await get(base, "/health");
    const handled = rows.find((row) => row.msg === "handled");
    say("handled row ms is an integer", Number.isInteger(handled?.ms));
    say("default handler timeout", moduleRef.get(HANDLER_TIMEOUT_MS, { strict: false }));
    await app.close();
  }
  // 3. a replaced guard: the request has no token, the replacement lets it through
  {
    const { app, base } = await start({ canActivate: () => true });
    say("overrideProvider(BearerGuard), no token", (await get(base, "/orders/PO-1")).status);
    await app.close();
  }
  // 3b. a handler past the deadline, with the answer and the rows before and after it ends
  {
    const gate = Promise.withResolvers();
    const slow = { ...memoryStore(), put: async () => { await gate.promise; } };
    const { app, base, rows } = await start(undefined, slow, 1);
    const res = await fetch(`${base}/orders`, { method: "POST", body: JSON.stringify({
      ref: "PO-1", tenantId: "t1", currency: "EUR",
      lines: [{ sku: "MUG", quantity: 1, unitPrice: "9.50" }] }),
    headers: { "content-type": "application/json", authorization: "Bearer tok-ana" } });
    say("past the deadline", `${res.status} rows ${rows.map((row) => row.msg)}`);
    gate.resolve();
    await new Promise((resolve) => setTimeout(resolve, 100));
    say("past the deadline, after the put ended", `rows ${rows.map((row) => row.msg)}`);
    await app.close();
  }
  // 3c. the own keys of instances built by hand, and whether each is a plain data property
  {
    const logger = createLogger({ sink: () => {} });
    const plain = (x) => Object.values(Object.getOwnPropertyDescriptors(x))
      .every((d) => d.writable && d.enumerable && d.configurable);
    for (const [name, x] of [
      ["BearerGuard", new BearerGuard(new Reflector())],
      ["LoggingInterceptor", new LoggingInterceptor(logger)],
      ["TimeoutInterceptor", new TimeoutInterceptor(5)],
      ["MethodNotAllowed", new MethodNotAllowed("GET")],
      ["AppExceptionFilter", new AppExceptionFilter(logger)],
      ["OrdersController", new OrdersController({})],
    ]) say(`${name} own keys`, `${Object.keys(x).length} keys, plain ${plain(x)}`);
  }
  // 4. the table of stub tokens
  say("stub tokens", [...STUB_TOKENS].map(([k, v]) => `${k} ${v.tenantId} ${v.role}`).join("; "));
  // 5. what the error mapping makes of values the tests never throw
  const shape = (value) => {
    try {
      const { status, code } = mapError(toKnownNestError(value));
      return `${status} ${code}`;
    } catch (error) {
      return `throws ${error.name}`;
    }
  };
  say("BadRequestException(text)", shape(new BadRequestException("plain")));
  say("NotFoundException()", shape(new NotFoundException()));
  say("HttpException(text, 418)", shape(new HttpException("teapot", 418)));
  say("HttpException(null, 400)", shape(new HttpException(null, 400)));
  say("BadRequestException with a plain Error cause",
    shape(new BadRequestException("x", { cause: new Error("not a parser error") })));
  say("body-parser error, not wrapped",
    shape({ status: 413, type: "entity.too.large", limit: 5 }));
  say("BadRequestException with a URIError cause",
    shape(new BadRequestException("x", { cause: new URIError("bad") })));
  say("BadRequestException with a body-parser cause", shape(new BadRequestException("x",
    { cause: Object.assign(new Error("x"), { status: 400, type: "entity.parse.failed" }) })));
  // 6. the metadata that the decorators write
  say("isPublic on HealthController", Reflect.getMetadata("isPublic", HealthController));
  say("Roles of the export", JSON.stringify(
    new Reflector().get(Roles, OrdersController.prototype.exportAll)));
} finally {
  rmSync(dir, { recursive: true, force: true });
}
