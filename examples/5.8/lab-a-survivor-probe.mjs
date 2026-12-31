// file: examples/5.8/lab-a-survivor-probe.mjs
// The inputs that probe-lab-a-survivors.sh runs against the compiled application of a
// scratch copy (SCRATCH, the folder that holds api-nest/dist) and prints as `name: value`
// lines: one line per observation, so a mutant that behaves like the original prints the
// same lines. Run with `node --enable-source-maps`. Each observation is an input that
// the tests of Lab A do not use: the longest backoff of the default queue (every sleep
// is recorded and ended at once, so no clock runs), the busy timeout of the lock file,
// what `close()` of the app did to the queue and to the lock handle, a nightly export
// whose directory is slow to make, whose rename is held, or whose stream is held open.
import { createRequire, syncBuiltinESMExports } from "node:module";
import fsPromises from "node:fs/promises";
import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { Readable } from "node:stream";
import { pathToFileURL } from "node:url";

const scratch = process.env.SCRATCH;
const require = createRequire(path.join(scratch, "package.json"));
require("reflect-metadata");
const { Test } = require("@nestjs/testing");
// A destroy hook that throws is logged by Nest, with a stack that holds a process id, a
// time and the scratch folder's name: the log is read here, not printed, and its first
// error line is one of the observations (the last block of this file).
const logged = new Set();
const write = process.stderr.write.bind(process.stderr);
process.stderr.write = (chunk, ...rest) => {
  const found = /(TypeError: [^\n\x1b]*)/.exec(String(chunk));
  if (found !== null) logged.add(found[1]);
  return typeof rest[rest.length - 1] === "function" ? rest[rest.length - 1]() : true;
};
const { AppError } = await import(pathToFileURL(path.join(scratch, "src/index.mts")));
const load = (file) => import(pathToFileURL(path.join(scratch, "api-nest/dist/api-nest", file)));
const { CoreModule } = await load("src/core/core.module.mjs");
const { DataModule } = await load("src/data/data.module.mjs");
const { OrdersModule } = await load("src/orders/orders.module.mjs");
const { JobsModule } = await load("src/jobs/jobs.module.mjs");
const { NightlyExport } = await load("src/jobs/nightly-export.mjs");
const { OrdersService } = await load("src/orders/orders.service.mjs");
const { TenantContext } = await load("src/tenant/tenant-context.mjs");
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

// 2. What closing the app did: to the queue, and to the lock file's handle (its busy
// timeout is read at the close, the handle is the one the module opened).
{
  const dir = await mkdtemp(path.join(tmpdir(), "survivor-"));
  const closed = [];
  const close = DatabaseSync.prototype.close;
  DatabaseSync.prototype.close = function (...args) {
    closed.push(this.prepare("PRAGMA busy_timeout").get().timeout);
    return close.apply(this, args);
  };
  const moduleRef = await modules({ lockFile: path.join(dir, "locks.sqlite") });
  const queue = moduleRef.get(JOB_QUEUE);
  const before = closed.length;
  await moduleRef.close();
  DatabaseSync.prototype.close = close;
  say("close: handles closed, busy timeout ms",
    `${closed.length - before} ${closed.slice(before).join(",")}`);
  say("close: queue then", await queue.add("x", {}).then(() => "accepts a job",
    (error) => `refuses: ${error.message}`));
  await rm(dir, { recursive: true, force: true });
}

// 2b. A job still running when the app closes: does close() wait for it?
{
  const moduleRef = await modules({});
  const queue = moduleRef.get(JOB_QUEUE);
  let release = () => undefined;
  const held = new Promise((resolve) => { release = resolve; });
  let started = () => undefined;
  const running = new Promise((resolve) => { started = resolve; });
  queue.process("hold", async () => { started(); await held; });
  await queue.add("hold", {});
  await running;
  let closed = false;
  const closing = moduleRef.close().then(() => { closed = true; });
  await new Promise((resolve) => real.setTimeout(resolve, 100));
  say("close with a job running: close ended first", closed);
  release();
  await closing;
}

// 3. The nightly export on a directory that is slow to make, a rename that is held,
// and a stream that is held open; the files a reader would see at each moment.
async function nightly(configure) {
  const dir = await mkdtemp(path.join(tmpdir(), "survivor-"));
  const exportDir = path.join(dir, "a", "b");
  const moduleRef = await modules({ exportDir });
  const orders = moduleRef.get(OrdersService);
  const tenants = moduleRef.get(TenantContext);
  const run = moduleRef.get(NightlyExport);
  await tenants.run(async () => {
    tenants.resolve("t-acme");
    await orders.place(order("A-1"));
  });
  try {
    return await configure({ run, orders, exportDir, dir });
  } finally {
    await moduleRef.close();
    await rm(dir, { recursive: true, force: true });
  }
}
const ls = (dir) => readdir(dir).then((names) => names.sort().join(" ") || "(empty)",
  () => "(no folder)");
const pause = (ms) => new Promise((resolve) => real.setTimeout(resolve, ms));

say("slow mkdir", await nightly(async ({ run, dir, exportDir }) => {
  const mkdir = fsPromises.mkdir;
  fsPromises.mkdir = async (...args) => { await pause(60); return mkdir(...args); };
  syncBuiltinESMExports();
  try {
    const outcome = await run.run().then(() => "ended ok",
      (error) => `failed: ${error.code ?? error.message}`);
    return `${outcome}; files ${await ls(exportDir)}`;
  } finally {
    fsPromises.mkdir = mkdir;
    syncBuiltinESMExports();
  }
}));

say("held rename: ended first", await nightly(
  async ({ run, exportDir }) => {
    const rename = fsPromises.rename;
    let release = () => undefined;
    const held = new Promise((resolve) => { release = resolve; });
    fsPromises.rename = async (...args) => { await held; return rename(...args); };
    syncBuiltinESMExports();
    let ended = false;
    const running = run.run().then(() => { ended = true; });
    await pause(150);
    const result = `${ended}; now: ${await ls(exportDir)}`;
    release();
    await running;
    fsPromises.rename = rename;
    syncBuiltinESMExports();
    return result;
  }));

say("held stream", await nightly(
  async ({ run, orders, exportDir }) => {
    const original = orders.exportLines.bind(orders);
    let release = () => undefined;
    const held = new Promise((resolve) => { release = resolve; });
    orders.exportLines = () => Readable.from((async function* () {
      yield* original();
      await held;
    })());
    const running = run.run();
    await pause(150);
    const during = await ls(exportDir);
    release();
    await running;
    return `during: ${during}; after: ${await ls(exportDir)}`;
  }));

process.stderr.write = write;
say("Nest logged",
  [...logged].sort().join(" | ") || "none");
