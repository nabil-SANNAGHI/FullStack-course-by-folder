// file: examples/5.8/lab-a-demo.mjs
// Lab A's demo (Section 5.8.11): the compiled AppModule (npm run build:nest) hosted on
// three ports with the `jobs` option. Port 3745 is one instance: three orders of two
// tenants are stored (201 each), the queue is drained and the receipt rows are read, then
// the nightly tick is fired by hand (no clock) and the export files are listed. Ports
// 3746 and 3747 are two instances that share one SQLite lock file: both ticks are
// fired at once and the log shows one export and one skip. A tenantless job is added to
// show it failing for good. Stub tokens are fixtures. It reads the LIVE compiled tree;
// wrapper: lab-a-demo.sh (ports, cleanup).
import { createRequire } from "node:module";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

const root = path.resolve(import.meta.dirname, "../../acme-orders");
const require = createRequire(path.join(root, "package.json"));
require("reflect-metadata");
const { NestFactory } = require("@nestjs/core");
const { SchedulerRegistry } = await import(pathToFileURL(require.resolve("@nestjs/schedule")));
const load = (file) => import(pathToFileURL(path.join(root, "api-nest/dist/api-nest", file)));
const { AppModule } = await load("src/app.module.mjs");
const { JOB_QUEUE } = await load("src/tokens.mjs");
const { createLogger } = await load("../server/src/log/logger.mjs");

const dir = process.env.DEMO_DIR;
const ANA = { authorization: "Bearer tok-ana" };
const GUS = { authorization: "Bearer tok-gus" };
const JSON_TYPE = { "content-type": "application/json" };
const order = (ref) => JSON.stringify({ ref, tenantId: "t1", currency: "EUR",
  lines: [{ sku: "MUG", quantity: 1, unitPrice: "9.50" }] });

// The rows the logger wrote, and a promise that resolves when a check on them holds:
// tested at every new row, so the demo waits for an event and never for a clock.
function collector() {
  const rows = [];
  const waiters = new Set();
  const sink = (line) => {
    rows.push(JSON.parse(line));
    for (const waiter of [...waiters]) waiter();
  };
  const until = (check) => new Promise((resolve) => {
    const test = () => check() && (waiters.delete(test), resolve());
    waiters.add(test);
    test();
  });
  return { rows, sink, until };
}

async function boot(port, jobs) {
  const { rows, sink, until } = collector();
  const logger = createLogger({ sink });
  const env = { API_TOKEN: "a-demo-token-of-20-chars" };
  const app = await NestFactory.create(
    AppModule.register({ env, logger, adapter: "memory", jobs }),
    { logger: false, bodyParser: false });
  await app.listen(port, "127.0.0.1");
  return { app, rows, until, base: `http://127.0.0.1:${port}` };
}
async function post(base, headers, ref) {
  // connection: close, so that no socket outlives the app it talked to
  const res = await fetch(`${base}/orders`, { method: "POST", body: order(ref),
    headers: { connection: "close", ...JSON_TYPE, ...headers } });
  await res.text();
  return res.status;
}
const logged = (rows, msg) => rows.filter((row) => row.msg === msg);
const tick = (app) => app.get(SchedulerRegistry).getCronJob("nightly-export").fireOnTick();
const queue = { concurrency: 2, attempts: 3, baseDelayMs: 1, maxDelayMs: 2 };

console.log("== one instance (3745)");
{
  const exportDir = path.join(dir, "export-one");
  const { app, rows, until, base } = await boot(3745, { queue, exportDir });
  const statuses = [await post(base, ANA, "PO-1"), await post(base, ANA, "PO-2"),
    await post(base, GUS, "GX-1")];
  console.log(`  POST x3 statuses              ${statuses.join(" ")}`);
  const jobs = app.get(JOB_QUEUE);
  await jobs.drain();
  const receipts = logged(rows, "receipt sent").map((r) => `${r.tenant}:${r.ref}`).sort();
  console.log(`  receipts sent                 ${receipts.join(" ")}`);
  console.log(`  failed jobs                   ${(await jobs.failed()).length}`);
  await jobs.add("order-receipt", { ref: "PO-1" }); // no tenant in the job
  await jobs.drain();
  const [lost] = await jobs.failed();
  console.log(`  a tenantless job              ${lost.state}, attempts ${lost.attempts}:`,
    lost.failedReason.replace(/job-\d+/, "job-N"));
  await tick(app);
  await until(() => logged(rows, "nightly export done").length === 1);
  const done = logged(rows, "nightly export done")[0];
  console.log(`  tick fired, counts            ${JSON.stringify(done.counts)}`);
  const files = (await readdir(exportDir)).sort();
  console.log(`  files                         ${files.join(" ")}`);
  const text = await readFile(path.join(exportDir, "t-globex.ndjson"), "utf8");
  console.log(`  t-globex.ndjson first ref     ${JSON.parse(text.split("\n")[0]).ref}`);
  await app.close();
}

console.log("== two instances, one lock file (3746, 3747)");
{
  const lockFile = path.join(dir, "locks.sqlite");
  const one = await boot(3746, { queue, lockFile });
  const two = await boot(3747, { queue, lockFile });
  await Promise.all([tick(one.app), tick(two.app)]);
  const all = () => [...one.rows, ...two.rows];
  const count = (msg) => logged(all(), msg).length;
  // a check is tested at every row of its own instance: either wakes it, so race them
  const finished = () => count("nightly export done") + count("nightly export skipped") === 2;
  await Promise.race([one.until(finished), two.until(finished)]);
  console.log(`  exports done                  ${count("nightly export done")}`);
  console.log(`  skips logged                  ${count("nightly export skipped")}`);
  console.log(`  skip reason                   ${logged(all(), "nightly export skipped")[0]?.reason}`);
  await one.app.close();
  await two.app.close();
}
