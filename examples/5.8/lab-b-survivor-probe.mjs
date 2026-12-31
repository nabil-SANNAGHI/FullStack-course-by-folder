// file: examples/5.8/lab-b-survivor-probe.mjs
// The inputs that probe-lab-b-survivors.sh runs against the compiled application of a
// scratch copy (SCRATCH, the folder that holds api-nest/dist) and prints as `name: value`
// lines: one line per observation, so a mutant that behaves like the original prints the
// same lines. Run with `node --enable-source-maps`. Each observation is an input that
// the tests of Lab B do not use: the longest backoff of the default queue (every sleep
// is recorded and ended at once, so no clock runs), the counter that the import's feed
// keeps, the number the import job reports for a batch, and the issues that the key
// schema reports for the inputs the controller reads them from.
import { createRequire } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";

const scratch = process.env.SCRATCH;
const require = createRequire(path.join(scratch, "package.json"));
require("reflect-metadata");
const { Test } = require("@nestjs/testing");
const { AppError } = await import(pathToFileURL(path.join(scratch, "src/index.mts")));
const load = (file) => import(pathToFileURL(path.join(scratch, "api-nest/dist/api-nest", file)));
const { CoreModule } = await load("src/core/core.module.mjs");
const { DataModule } = await load("src/data/data.module.mjs");
const { OrdersModule } = await load("src/orders/orders.module.mjs");
const { JobsModule } = await load("src/jobs/jobs.module.mjs");
const { feedOf, ImportProcessor } = await load("src/jobs/import.processor.mjs");
const { idempotencyKey } = await load("src/jobs/imports.dto.mjs");
const { JOB_QUEUE } = await load("src/tokens.mjs");
const { createLogger } = await load("../server/src/log/logger.mjs");

const say = (name, value) => console.log(`${name}: ${value}`);
const logger = createLogger({ sink: () => {} });
const order = (ref) => ({ ref, tenantId: "t1", currency: "EUR",
  lines: [{ sku: "MUG", quantity: 1, unitPrice: "9.50" }] });
const modules = (jobs) => Test.createTestingModule({
  imports: [CoreModule.forRoot({ env: { API_TOKEN: "a-test-token-of-20-chars-or-more" }, logger }),
    DataModule.register({ adapter: "memory" }), OrdersModule, JobsModule.register(jobs)],
}).compile();
const real = { setTimeout: globalThis.setTimeout };

// 1. The backoff of the default queue: seven waits for eight tries, recorded and ended
// at once. `random` is fixed so that a wait is the cap of its try.
{
  const waits = [];
  globalThis.setTimeout = (fn, ms, ...rest) => {
    if (ms >= 50) { waits.push(ms); return real.setTimeout(fn, 0, ...rest); }
    return real.setTimeout(fn, ms, ...rest);
  };
  const moduleRef = await modules({ queue: { attempts: 8, random: () => 1 } });
  const queue = moduleRef.get(JOB_QUEUE);
  queue.process("down", async () => {
    throw new AppError("SUPPLIER_UNAVAILABLE", "down", { retryable: true });
  });
  const { id } = await queue.add("down", {});
  await queue.drain();
  globalThis.setTimeout = real.setTimeout;
  const job = await queue.get(id);
  say("default queue waits", waits.join(","));
  say("8 tries: state and tries", `${job.state} ${job.attempts}`);
  await moduleRef.close();
}

// 2. The feed that the import reads: the counter it starts with (supplierOrders reads
// pages, never this field).
say("feed requests before reading", feedOf([order("X-1")]).requests);

// 3. The number an import job reports for three rows, run by the processor itself in the
// tenant of its job.
{
  const moduleRef = await modules({ queue: { attempts: 1 } });
  const processor = moduleRef.get(ImportProcessor);
  const rows = [order("P-1"), order("P-2"), order("P-3")];
  const result = await processor.importRows({ id: "j", name: "import-orders",
    data: { tenant: "t-acme", rows } });
  say("import of three rows reports", JSON.stringify(result));
  await moduleRef.close();
}

// 4. The issues the key schema reports: the controller reads the message of the first.
for (const [label, value] of [["missing", undefined], ["short", "abc"], ["spaces", "a b c d e f g h"],
  ["long", "x".repeat(65)], ["number", 12345678]]) {
  const result = idempotencyKey.safeParse(value);
  say(`key ${label}: issues`, result.success ? "none (valid)" : result.error.issues.length);
}
