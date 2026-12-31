// file: examples/5.8/lab-b-demo.mjs
// Lab B's demo (Section 5.8.12): the compiled AppModule (npm run build:nest) hosted on
// ports 3745 to 3747 with the `jobs` option. Port 3745 is one instance: an import is
// accepted (202, Location), replayed with its key, refused with another body (409), read
// until it has succeeded, hidden from another tenant (404), and no receipt job comes of
// it. Ports 3746 and 3747 are two instances: one key and one body make one job on each
// (the claims live in the process). Port 3745 again, on the SQLite adapter, closes while
// an import is writing: the close waits and the job succeeds. Job ids are UUIDs, so the
// demo prints whether they are equal, never their text. Stub tokens are fixtures. It
// reads the LIVE compiled tree; wrapper: lab-b-demo.sh (ports, cleanup).
import { createRequire } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";

const root = path.resolve(import.meta.dirname, "../../acme-orders");
const require = createRequire(path.join(root, "package.json"));
require("reflect-metadata");
const { NestFactory } = require("@nestjs/core");
const load = (file) => import(pathToFileURL(path.join(root, "api-nest/dist/api-nest", file)));
const { AppModule } = await load("src/app.module.mjs");
const { JOB_QUEUE, ORDER_ADAPTER } = await load("src/tokens.mjs");
const { createLogger } = await load("../server/src/log/logger.mjs");

const ANA = { authorization: "Bearer tok-ana" };
const GUS = { authorization: "Bearer tok-gus" };
const JSON_TYPE = { "content-type": "application/json" };
const row = (ref) => ({ ref, tenantId: "t1", currency: "EUR",
  lines: [{ sku: "MUG", quantity: 1, unitPrice: "9.50" }] });
const queue = { concurrency: 2, attempts: 3, baseDelayMs: 1, maxDelayMs: 2 };

async function boot(port, extra = {}) {
  const rows = [];
  const logger = createLogger({ sink: (line) => rows.push(JSON.parse(line)) });
  const env = { API_TOKEN: "a-demo-token-of-20-chars" };
  const app = await NestFactory.create(
    AppModule.register({ env, logger, adapter: "memory", jobs: { queue }, ...extra }),
    { logger: false, bodyParser: false });
  await app.listen(port, "127.0.0.1");
  return { app, rows, base: `http://127.0.0.1:${port}` };
}
// connection: close, so that no socket outlives the app it talked to
async function call(base, pathname, { method = "GET", headers = {}, body } = {}) {
  const res = await fetch(`${base}${pathname}`, { method, body: body && JSON.stringify(body),
    headers: { connection: "close", ...JSON_TYPE, ...headers } });
  const text = await res.text();
  return { res, status: res.status, json: text === "" ? undefined : JSON.parse(text) };
}
const post = (base, headers, key, rows) => call(base, "/imports",
  { method: "POST", headers: { ...headers, "idempotency-key": key }, body: { rows } });
const pad = (label) => `  ${label.padEnd(30)}`;

console.log("== one instance (3745)");
{
  const { app, rows, base } = await boot(3745);
  const jobs = app.get(JOB_QUEUE);
  const batch = [row("PO-1"), row("PO-2"), row("PO-3")];
  const first = await post(base, ANA, "demo-key-0001", batch);
  const id = first.json.id;
  console.log(`${pad("POST /imports")}${first.status} ${first.json.status}, Location is` +
    ` /imports/<id>: ${first.res.headers.get("location") === `/imports/${id}`}`);
  const again = await post(base, ANA, "demo-key-0001", batch);
  console.log(`${pad("same key, same body")}${again.status}, same id: ${again.json.id === id},` +
    ` idempotent-replayed: ${again.res.headers.get("idempotent-replayed")}`);
  const clash = await post(base, ANA, "demo-key-0001", [row("PO-9")]);
  console.log(`${pad("same key, another body")}${clash.status} ${clash.json.error.code}`);
  const nokey = await call(base, "/imports", { method: "POST", headers: ANA,
    body: { rows: batch } });
  console.log(`${pad("no key")}${nokey.status} ${nokey.json.error.code}`);
  await jobs.drain();
  const done = await call(base, `/imports/${id}`, { headers: ANA });
  console.log(`${pad("GET /imports/<id>")}${done.status} ${done.json.status}, ` +
    `attempts ${done.json.attempts}, stored ${done.json.stored}`);
  const other = await call(base, `/imports/${id}`, { headers: GUS });
  console.log(`${pad("another tenant")}${other.status} ${other.json.error.code}`);
  const sameKey = await post(base, GUS, "demo-key-0001", batch);
  console.log(`${pad("same key, another tenant")}${sameKey.status}, same id: ` +
    `${sameKey.json.id === id}`);
  const word = await call(base, "/imports/batch", { headers: ANA });
  console.log(`${pad("GET /imports/batch")}${word.status} ${word.json.error.code}`);
  const wrong = await call(base, "/imports", { headers: ANA });
  console.log(`${pad("GET /imports")}${wrong.status}, allow: ${wrong.res.headers.get("allow")}`);
  const list = await call(base, "/orders", { headers: ANA });
  console.log(`${pad("GET /orders (acme)")}${list.json.items.map((o) => o.ref).join(" ")}`);
  const receipts = rows.filter((r) => r.msg === "receipt sent").length;
  const placed = rows.filter((r) => r.msg === "orders placed");
  console.log(`${pad("receipt rows, placed rows")}${receipts}, ${placed.length} ` +
    `(count ${placed[0]?.count})`);
  await app.close();
}

console.log("== two instances, one key (3746, 3747)");
{
  const one = await boot(3746);
  const two = await boot(3747);
  const batch = [row("PO-1")];
  const a = await post(one.base, ANA, "demo-key-0002", batch);
  const b = await post(two.base, ANA, "demo-key-0002", batch);
  console.log(`${pad("both answer")}${a.status} ${b.status}, same id: ${a.json.id === b.json.id}`);
  await one.app.get(JOB_QUEUE).drain();
  await two.app.get(JOB_QUEUE).drain();
  const count = (inst) => inst.rows.filter((r) => r.msg === "orders placed").length;
  console.log(`${pad("imports run")}${count(one)} on one, ${count(two)} on the other`);
  await one.app.close();
  await two.app.close();
}

console.log("== close while an import writes (3745, sqlite)");
{
  const { app, base } = await boot(3745, { adapter: "sqlite" });
  const adapter = app.get(ORDER_ADAPTER);
  const putAll = adapter.putAll.bind(adapter);
  let enter = () => {};
  let proceed = () => {};
  const inside = new Promise((resolve) => { enter = resolve; });
  const write = new Promise((resolve) => { proceed = resolve; });
  adapter.putAll = async (orders) => {
    enter();
    await write;
    return putAll(orders);
  };
  const jobs = app.get(JOB_QUEUE);
  const res = await post(base, ANA, "demo-key-0003", [row("PO-1")]);
  await inside;
  let closed = false;
  const closing = app.close().then(() => { closed = true; });
  await new Promise((resolve) => setImmediate(resolve));
  console.log(`${pad("close while writing")}finished: ${closed}`);
  proceed();
  await closing;
  const job = await jobs.get(res.json.id);
  console.log(`${pad("after close")}${job.state}, result ${JSON.stringify(job.result)}`);
  console.log(`${pad("a new job after close")}` +
    `${await jobs.add("x", {}).then(() => "accepted", (e) => `refused: ${e.message}`)}`);
}
