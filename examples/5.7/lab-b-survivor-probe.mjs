// file: examples/5.7/lab-b-survivor-probe.mjs
// The inputs that probe-lab-b-survivors.sh runs against the compiled application of a
// scratch copy (SCRATCH, the folder that holds api-nest/dist) and prints as `name: value`
// lines: one line per observation, so a mutant that behaves like the original prints the
// same lines. Run with `node --enable-source-maps`. Each observation is an input that
// the tests of Lab B do not use: the cursor answers of Lab A's probe over the new service,
// the errors Nest logs when a handle was closed early, the text of the late-write error, a
// unit started from inside an ended one, the calls that reach the adapter when `placeMany`
// runs, and the batch route over HTTP with and without its mark.
import { createRequire } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";

const scratch = process.env.SCRATCH;
const require = createRequire(path.join(scratch, "package.json"));
require("reflect-metadata");
const { Test } = require("@nestjs/testing");
const load = (file) => import(pathToFileURL(path.join(scratch, "api-nest/dist/api-nest", file)));
const { DataModule, SQLITE_DB } = await load("src/data/data.module.mjs");
const { CoreModule } = await load("src/core/core.module.mjs");
const { OrdersModule } = await load("src/orders/orders.module.mjs");
const { OrdersService } = await load("src/orders/orders.service.mjs");
const { OrdersController } = await load("src/orders/orders.controller.mjs");
const { PipelineModule } = await load("src/pipeline/pipeline.module.mjs");
const { TransactionManager, UnitEndedError } = await load("src/data/transaction.mjs");
const { TRANSACTIONAL } = await load("src/data/transactional.mjs");
const { TenantContext } = await load("src/tenant/tenant-context.mjs");
const { ORDER_ADAPTER, ORDER_REPOSITORY } = await load("src/tokens.mjs");
const { decodeCursor } = await load("../server/src/codec/cursor.mjs");
const { createLogger } = await load("../server/src/log/logger.mjs");

const say = (name, value) => console.log(`${name}: ${value}`);
const TOKEN = "a-test-token-of-20-chars-or-more";
const order = (ref) => ({ ref, tenantId: "t1", currency: "EUR",
  lines: [{ sku: "MUG", quantity: 1, unitPrice: "9.50" }] });

// An application over one adapter, with the rows its logger wrote.
async function app(adapter, extra = []) {
  const rows = [];
  const logger = createLogger({ sink: (line) => rows.push(JSON.parse(line)) });
  const moduleRef = await Test.createTestingModule({
    imports: [CoreModule.forRoot({ env: { API_TOKEN: TOKEN }, logger }),
      DataModule.register({ adapter }), OrdersModule, ...extra],
  }).compile();
  const tenants = moduleRef.get(TenantContext);
  const inTenant = (fn) => tenants.run(() => { tenants.resolve("t-a"); return fn(); });
  return { moduleRef, rows, inTenant, service: moduleRef.get(OrdersService) };
}

for (const adapter of ["memory", "sqlite"]) {
  const { moduleRef, inTenant, service } = await app(adapter);
  await inTenant(async () => {
    for (const ref of ["A", "B", "C"]) await service.place(order(ref));
    const walked = [];
    let next;
    do {
      const page = await service.list({ limit: 1, ...(next ? { cursor: decodeCursor(next) } : {}) });
      walked.push(page.items.map((o) => o.ref).join("") + (page.next ? ">" : "."));
      next = page.next;
    } while (next !== undefined);
    say(`${adapter} cursor walk, limit 1`, walked.join(" "));
    const real = decodeCursor((await service.list({ limit: 1 })).next);
    for (const [label, cursor] of [["valid", real], ["wrong id", { ...real, id: "B" }],
      ["position 0", { ...real, createdAtMs: 0 }], ["position 99", { ...real, createdAtMs: 99 }]]) {
      const result = await service.list({ limit: 1, cursor }).then(
        (page) => page.items.map((o) => o.ref).join(","), (error) => error.code);
      say(`${adapter} cursor ${label}`, result);
    }
  });
  await moduleRef.close();
}

// A handle closed before the application is: Nest logs a hook that throws, and close()
// still resolves, so only what reaches the standard error tells the two apart.
{
  const written = [];
  const write = process.stderr.write.bind(process.stderr);
  process.stderr.write = (chunk) => (written.push(String(chunk)), true);
  try {
    const { moduleRef } = await app("sqlite");
    moduleRef.get(SQLITE_DB).close();
    await moduleRef.close();
  } finally {
    process.stderr.write = write;
  }
  say("close() resolved; the destroy hook's error reached stderr",
    written.some((text) => text.includes("database is not open")));
}

// The text of the error a late write gets, and a unit started from inside an ended one.
{
  const { moduleRef, inTenant } = await app("memory");
  const manager = moduleRef.get(TransactionManager);
  const repository = moduleRef.get(ORDER_REPOSITORY);
  say("UnitEndedError message", new UnitEndedError().message);
  await inTenant(async () => {
    let late = Promise.resolve();
    await manager.run(async () => {
      late = (async () => {
        await new Promise((resolve) => setImmediate(resolve)); // after the unit ended
        await manager.run(() => repository.put(order("NEW-UNIT")));
        return "committed";
      })().catch((error) => error.name);
    });
    say("a run started inside an ended unit", await late);
    say("  and the order it wrote is stored", (await repository.get("NEW-UNIT")) !== undefined);
  });
  await moduleRef.close();
}

// What reaches the adapter when placeMany runs: the sizes of its putAll calls and the
// number of its put calls, then the rows logged.
{
  const { moduleRef, rows, inTenant, service } = await app("memory");
  const adapter = moduleRef.get(ORDER_ADAPTER);
  const calls = [];
  const [putAll, put] = [adapter.putAll, adapter.put];
  adapter.putAll = (orders) => (calls.push(`putAll ${orders.length}`), putAll(orders));
  adapter.put = (one) => (calls.push("put 1"), put(one));
  await inTenant(() => service.placeMany([order("A"), order("B"), order("C")]));
  say("placeMany: calls that reach the adapter", calls.join(", "));
  say("placeMany: rows", rows.map((r) => `${r.msg} ${r.count}`).join(", "));
  await moduleRef.close();
}

// The batch route over HTTP, and whether its handler carries the mark.
{
  const { moduleRef, rows } = await app("memory", [PipelineModule]);
  const nest = moduleRef.createNestApplication({ logger: false, bodyParser: true });
  await nest.listen(0, "127.0.0.1");
  const base = `http://127.0.0.1:${nest.getHttpServer().address().port}`;
  const headers = { "content-type": "application/json", authorization: "Bearer tok-ana",
    connection: "close" };
  const post = (orders) => fetch(`${base}/orders/batch`,
    { method: "POST", headers, body: JSON.stringify({ orders }) });
  const res = await post([order("A"), order("B"), order("C")]);
  say("batch of three: status and body", `${res.status} ${await res.text()}`);
  const list = await fetch(`${base}/orders`, { headers });
  say("  stored", (await list.json()).items.map((o) => o.ref).join(","));
  say("  rows", rows.filter((r) => r.msg === "orders placed").map((r) => r.count).join(","));
  say("batch handler carries the transactional mark",
    Reflect.getMetadata(TRANSACTIONAL, OrdersController.prototype.createBatch));
  await nest.close();
}
