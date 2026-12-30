// file: examples/5.4/lab-a-survivor-probe.mjs
// The inputs that probe-lab-a-survivors.sh runs against the compiled application of a
// scratch copy (SCRATCH, the folder that holds api-nest/dist) and prints as `name: value`
// lines: one line per observation, so a mutant that behaves like the original prints the
// same lines. Run with `node --enable-source-maps`. Each observation is an input that
// the 22 tests of the orders area do not use: a query with two bad fields, a store whose
// put rejects, a ref with lower-case letters, the whole POST answer, the metadata of the
// decorated classes and the own keys of the instances.
import { mkdtempSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

const scratch = process.env.SCRATCH;
const require = createRequire(path.join(scratch, "package.json"));
require("reflect-metadata");
const { Test } = require("@nestjs/testing");
const load = (file) => import(pathToFileURL(path.join(scratch, "api-nest/dist/api-nest", file)));
const { CoreModule } = await load("src/core/core.module.mjs");
const { StoreModule } = await load("src/store/store.module.mjs");
const { OrdersModule } = await load("src/orders/orders.module.mjs");
const { OrdersController } = await load("src/orders/orders.controller.mjs");
const { OrdersService } = await load("src/orders/orders.service.mjs");
const { ORDER_STORE } = await load("src/tokens.mjs");
const { createLogger } = await load("../server/src/log/logger.mjs");

const logger = createLogger({ sink: () => {} }); // no row on the standard output
const say = (name, value) => console.log(`${name}: ${value}`);
const dir = mkdtempSync(path.join(tmpdir(), "survivor-"));
const env = { API_TOKEN: "a-test-token-of-20-chars-or-more", DATA_DIR: dir };
const order = (ref) => ({ ref, tenantId: "t1", currency: "EUR",
  lines: [{ sku: "MUG", quantity: 1, unitPrice: "9.50" }] });
const post = (base, body) => fetch(`${base}/orders`, { method: "POST",
  headers: { "content-type": "application/json" }, body: JSON.stringify(body) });

async function start(store) {
  const moduleRef = await Test.createTestingModule({
    imports: [CoreModule.forRoot({ env, logger }), StoreModule.forRoot({ store }), OrdersModule],
  }).compile();
  const app = moduleRef.createNestApplication({ logger: false });
  await app.listen(0, "127.0.0.1");
  return { app, moduleRef, base: `http://127.0.0.1:${app.getHttpServer().address().port}` };
}

try {
  // 1. a query with two bad fields: how the messages are joined, and how many there are
  {
    const { app, base } = await start();
    const res = await fetch(`${base}/orders?limit=0&cursor=%21%21`);
    const { message } = (await res.json()).error;
    // the two messages are Zod's; shortened so that a line stays under 90 characters
    const short = message.replace(/Too small: expected number to be >=1/, "limit")
      .replace(/cursor has bad characters/, "cursor");
    say("bad fields", `${res.status} ${short}`);
    await app.close();
  }
  // 2. a store whose put rejects: the status, and the rejections nobody handled
  {
    const failing = { get: () => undefined, put: async () => { throw new Error("disk full"); },
      close: async () => {}, size: 0 };
    let unhandled = 0;
    process.on("unhandledRejection", () => unhandled++);
    const { app, base } = await start(failing);
    const res = await post(base, order("PO-1"));
    await new Promise((resolve) => setTimeout(resolve, 100));
    say("put rejects", `${res.status} unhandled rejections ${unhandled}`);
    await app.close();
    process.removeAllListeners("unhandledRejection");
  }
  // 3. a stored ref with lower-case letters
  {
    const { app, base, moduleRef } = await start();
    await moduleRef.get(ORDER_STORE).put(order("po-1"));
    const res = await fetch(`${base}/orders/po-1`);
    say("GET a lower-case ref", res.status);
    await app.close();
  }
  // 4. the whole POST answer: a valid order twice, an invalid one
  {
    const { app, base } = await start();
    for (const [label, body] of [["valid", order("PO-2")], ["again", order("PO-2")],
      ["invalid", { ref: "PO-3" }]]) {
      const res = await post(base, body);
      const skip = ["date", "connection", "keep-alive"]; // not the application's
      const headers = [...res.headers.keys()].filter((k) => !skip.includes(k)).sort();
      const keys = Object.keys(await res.json()).join("+");
      say(`POST ${label}`, `${res.status} ${headers.join(",")} body:${keys}`);
    }
    await app.close();
  }
  // 5. the metadata of the handlers and the decorated classes
  const handler = OrdersController.prototype.create;
  say("create metadata", ["path", "method", "__httpCode__"]
    .map((k) => `${k}=${JSON.stringify(Reflect.getMetadata(k, handler))}`).join(" "));
  for (const [name, cls] of [["OrdersService", OrdersService], ["OrdersController", OrdersController]]) {
    say(`${name} __injectable__`, Reflect.getMetadata("__injectable__", cls));
  }
  // 6. the own keys of the instances, and whether every descriptor is a plain data property
  {
    const { app, moduleRef } = await start();
    const own = (x) => Object.keys(x).join(",");
    const plain = (x) => Object.values(Object.getOwnPropertyDescriptors(x))
      .every((d) => d.writable && d.enumerable && d.configurable);
    const service = moduleRef.get(OrdersService);
    const controller = moduleRef.get(OrdersController);
    say("OrdersService keys", `${own(service)} plain ${plain(service)}`);
    say("OrdersController keys", `${own(controller)} plain ${plain(controller)}`);
    await app.close();
  }
} finally {
  rmSync(dir, { recursive: true, force: true });
}
