// file: examples/5.5/lab-b-survivor-probe.mjs
// The inputs that probe-lab-b-survivors.sh runs against the compiled application of a
// scratch copy (SCRATCH, the folder that holds api-nest/dist) and prints as `name: value`
// lines: one line per observation, so a mutant that behaves like the original prints the
// same lines. Run with `node --enable-source-maps`. Each observation is an input that the
// tests of Lab B do not send: a body of 1 MiB through AppModule without a bodyLimit, a
// DELETE with a body, a chunked body over the limit, a non-GET method on the export, the
// order in which a guard and an interceptor run, and the own keys of two instances.
import { createRequire } from "node:module";
import { Readable } from "node:stream";
import path from "node:path";
import { pathToFileURL } from "node:url";

const scratch = process.env.SCRATCH;
const require = createRequire(path.join(scratch, "package.json"));
require("reflect-metadata");
const { Test } = require("@nestjs/testing");
const load = (file) => import(pathToFileURL(path.join(scratch, "api-nest/dist/api-nest", file)));
const { AppModule } = await load("src/app.module.mjs");
const { BearerGuard } = await load("src/auth/bearer.guard.mjs");
const { OrdersController } = await load("src/orders/orders.controller.mjs");
const { LoggingInterceptor } = await load("src/pipeline/logging.interceptor.mjs");
const { createNestHost } = await load("src/nest-host.mjs");
const { createLogger } = await load("../server/src/log/logger.mjs");
const { listen } = await load("../server/src/http/http-server.mjs");

const say = (name, value) => console.log(`${name}: ${value}`);
const env = { API_TOKEN: "a-test-token-of-20-chars-or-more" };
const ana = { authorization: "Bearer tok-ana" };
const json = { "content-type": "application/json" };
const logger = createLogger({ sink: () => {} });
const memoryStore = () => {
  const orders = new Map();
  return { size: 0, logSize: 0, repairedTail: false, get: (ref) => orders.get(ref),
    put: async (next) => void orders.set(next.ref, next), compact: async () => {},
    close: async () => {}, [Symbol.asyncDispose]: async () => {} };
};
const order = { ref: "PO-1", tenantId: "t1", currency: "EUR",
  lines: [{ sku: "MUG", quantity: 1, unitPrice: "9.50" }] };
const exportLines = () => Readable.from([]);
const trace = [];

// The order of a guard and an interceptor: spies on the prototypes, before the app exists.
const canActivate = BearerGuard.prototype.canActivate;
BearerGuard.prototype.canActivate = function (...args) {
  trace.push("guard");
  return canActivate.apply(this, args);
};
const intercept = LoggingInterceptor.prototype.intercept;
LoggingInterceptor.prototype.intercept = function (...args) {
  trace.push("logging");
  return intercept.apply(this, args);
};

async function host(options = {}) {
  const nest = createNestHost(env);
  const server = await nest.createServer({ store: memoryStore(), exportLines, logger,
    ...options });
  const port = await listen(server);
  return { base: `http://127.0.0.1:${port}`,
    async close() { server.closeAllConnections(); server.close(); await nest.close(); } };
}

try {
  // 1. AppModule without a bodyLimit: the default of 1 MiB, at its edge
  {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule.register({ env, logger, store: memoryStore(), exportLines })],
    }).compile();
    const app = moduleRef.createNestApplication({ logger: false, bodyParser: false });
    await app.listen(0, "127.0.0.1");
    const base = `http://127.0.0.1:${app.getHttpServer().address().port}`;
    const shell = JSON.stringify({ ...order, pad: "" }).length;
    for (const size of [1_048_575, 1_048_576, 1_048_577]) {
      const body = JSON.stringify({ ...order, pad: "x".repeat(size - shell) });
      const res = await fetch(`${base}/orders`, { method: "POST", body,
        headers: { ...json, ...ana } });
      say(`default limit, a body of ${size} bytes`, res.status);
    }
    trace.length = 0;
    await fetch(`${base}/health`);
    say("a guard and an interceptor run", trace.join(" then "));
    await app.close();
  }
  // 2. the host: a DELETE with a body, a chunked body over the limit, the export's methods
  {
    const small = await host({ bodyLimit: 64 });
    const bad = await fetch(`${small.base}/orders`,
      { method: "DELETE", headers: { ...json, ...ana }, body: "{" });
    say("DELETE /orders with a body that is not JSON", `${bad.status} allow ${bad.headers.get("allow")}`);
    const bytes = new TextEncoder().encode(JSON.stringify({ ...order, pad: "x".repeat(200) }));
    const chunks = new ReadableStream({ start(controller) {
      for (let i = 0; i < bytes.length; i += 50) controller.enqueue(bytes.slice(i, i + 50));
      controller.close();
    } });
    const chunked = await fetch(`${small.base}/orders`, { method: "POST", duplex: "half",
      headers: { ...json, ...ana }, body: chunks });
    say("a chunked body of 200 bytes, limit 64", chunked.status);
    await small.close();
    const normal = await host();
    for (const method of ["POST", "PUT", "PATCH", "DELETE", "OPTIONS"]) {
      const res = await fetch(`${normal.base}/orders/export`, { method, headers: ana });
      say(`${method} /orders/export`, `${res.status} allow ${res.headers.get("allow")}`);
    }
    const lost = await fetch(`${normal.base}/nowhere`, { headers: { ...ana, "x-request-id": "r-1" } });
    say("x-request-id on an unknown path", `${lost.status} ${lost.headers.get("x-request-id")}`);
    await normal.close();
  }
  // 3. the own keys of two instances: a field and its declaration
  say("AppModule instance keys", Object.getOwnPropertyNames(new AppModule(5)).join(","));
  say("OrdersController instance keys",
    Object.getOwnPropertyNames(new OrdersController({})).join(","));
} finally {
  BearerGuard.prototype.canActivate = canActivate;
  LoggingInterceptor.prototype.intercept = intercept;
}
