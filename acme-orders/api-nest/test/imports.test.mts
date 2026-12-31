// file: acme-orders/api-nest/test/imports.test.mts
// POST /imports answers 202 with a job id; GET /imports/:id says how the job is going;
// the Idempotency-Key makes a retried POST one job. No test sleeps: a gate holds the
// queue or a write, and `drain()` waits for the job.
import "reflect-metadata";
import assert from "node:assert/strict";
import { test } from "node:test";
import type { TestContext } from "node:test";
import { NestFactory } from "@nestjs/core";
import { AppError } from "acme-orders";
import { AppModule } from "../src/app.module.mts";
import type { OrderRepository } from "../src/data/order-repository.mts";
import { feedOf } from "../src/jobs/import.processor.mts";
import { JOB_QUEUE, ORDER_ADAPTER } from "../src/tokens.mts";
import { TOKEN, order, rowsLogger } from "./helpers.mts";
import { FAST, gate, startJobs } from "./jobs-helpers.mts";
import type { Gate, JobsApp } from "./jobs-helpers.mts";
import { acme, globex } from "./tenant-helpers.mts";

const limit = { timeout: 30_000 };
const json = { "content-type": "application/json" };
const KEY = "import-key-0001";
const rowsOf = (...refs: string[]) => refs.map((ref) => order(ref));
const submit = (base: string, body: unknown, headers: object,
  key: string | null = KEY) =>
  fetch(`${base}/imports`, { method: "POST", body: JSON.stringify(body),
    headers: { ...json, ...headers, ...(key === null ? {} : { "idempotency-key": key }) },
  });
const status = (base: string, id: string, headers: object = acme) =>
  fetch(`${base}/imports/${id}`, { headers });
const idOf = async (res: Response) => ((await res.json()) as { id: string }).id;
const viewOf = async (res: Response) => (await res.json()) as Record<string, unknown>;
// Opens the gates when the test ends, before the app closes (hooks run in the order they
// are registered): a failed assertion must not leave a job held, as close() waits for it.
const opens = (t: TestContext, ...gates: Gate[]): void =>
  t.after(() => { for (const g of gates) g.open(); });
const placed = (app: JobsApp) => app.rows.filter((r) => r["msg"] === "orders placed");

test("202 with a Location; the job is queued, then running, then succeeded", limit,
  async (t) => {
    const [started, release, inside, write] = [gate(), gate(), gate(), gate()];
    opens(t, release, write);
    const { base, queue, moduleRef } = await startJobs(t,
      { jobs: { queue: { ...FAST, concurrency: 1 } } });
    queue.process("hold", async () => { started.open(); await release.opened; });
    await queue.add("hold", {}); // the only loop is busy: the import waits behind it
    await started.opened;
    const res = await submit(base, { rows: rowsOf("I-1", "I-2") }, acme);
    const id = await idOf(res.clone());
    assert.deepEqual([res.status, await viewOf(res), res.headers.get("location")],
      [202, { id, status: "queued" }, `/imports/${id}`]);
    assert.deepEqual(await viewOf(await status(base, id)),
      { id, status: "queued", attempts: 0 });
    const adapter = moduleRef.get<OrderRepository>(ORDER_ADAPTER);
    const putAll = adapter.putAll.bind(adapter);
    adapter.putAll = async (orders) => {
      inside.open();
      await write.opened;
      return putAll(orders);
    };
    release.open();
    await inside.opened;
    assert.deepEqual(await viewOf(await status(base, id)),
      { id, status: "running", attempts: 1 });
    write.open();
    await queue.drain();
    assert.deepEqual(await viewOf(await status(base, id)),
      { id, status: "succeeded", attempts: 1, stored: 2 });
  });

test("each import stores its rows in its own tenant; no receipt job is made", limit,
  async (t) => {
    const app = await startJobs(t);
    const { base, queue } = app;
    const id = await idOf(await submit(base, { rows: rowsOf("I-1", "I-2") }, acme));
    const theirs = await idOf(await submit(base, { rows: rowsOf("G-1") }, globex));
    await queue.drain();
    assert.deepEqual(await viewOf(await status(base, id)),
      { id, status: "succeeded", attempts: 1, stored: 2 });
    assert.equal((await queue.get(id))?.name, "import-orders");
    assert.deepEqual(await viewOf(await status(base, theirs, globex)),
      { id: theirs, status: "succeeded", attempts: 1, stored: 1 });
    const refsOf = async (headers: object) => {
      const list = await fetch(`${base}/orders`, { headers });
      const body = (await list.json()) as { items: { ref: string }[] };
      return body.items.map((o) => o.ref);
    };
    assert.deepEqual([await refsOf(acme), await refsOf(globex)],
      [["I-1", "I-2"], ["G-1"]]);
    // placeMany emits no order.stored per row: one log row each, no listener, no receipt
    assert.deepEqual(placed(app).map((r) => r["count"]), [2, 1]);
    assert.equal(app.rows.filter((r) => r["msg"] === "receipt sent").length, 0);
    assert.equal(await queue.get("job-1"), undefined); // a receipt job would be job-1
  });

test("the same key and body again: the same job, flagged as a replay, one run", limit,
  async (t) => {
    const app = await startJobs(t);
    const first = await submit(app.base, { rows: rowsOf("I-1") }, acme);
    const again = await submit(app.base, { rows: rowsOf("I-1") }, acme);
    const [a, b] = [await idOf(first.clone()), await idOf(again.clone())];
    assert.deepEqual([again.status, b, again.headers.get("idempotent-replayed"),
      first.headers.get("idempotent-replayed")], [202, a, "true", null]);
    await app.queue.drain();
    assert.equal(placed(app).length, 1);
  });

test("the same key with another body is a 409 and queues nothing", limit, async (t) => {
  const { base, queue } = await startJobs(t);
  await submit(base, { rows: rowsOf("I-1", "I-2") }, acme);
  const clash = await submit(base, { rows: rowsOf("I-1", "I-3") }, acme); // the 2nd row
  assert.deepEqual([clash.status, await clash.json()],
    [409, { error: { code: "IDEMPOTENCY_KEY_REUSED",
      message: "this Idempotency-Key was used with a different body" } }]);
  await queue.drain();
  const list = await fetch(`${base}/orders`, { headers: acme });
  assert.equal(((await list.json()) as { items: unknown[] }).items.length, 2);
});

test("twenty requests with one key make one job, while the first is inside add()",
  limit, async (t) => {
    const [inside, proceed] = [gate(), gate()];
    opens(t, proceed);
    const app = await startJobs(t);
    const { base, queue } = app;
    const add = queue.add.bind(queue);
    let calls = 0;
    // a real queue is a network call: only the first add waits, and the claim must not
    queue.add = (async (...args: Parameters<typeof add>) => {
      calls += 1;
      if (calls === 1) {
        inside.open();
        await proceed.opened;
      }
      return add(...args);
    }) as typeof queue.add;
    const first = submit(base, { rows: rowsOf("I-1") }, acme);
    await inside.opened; // the first request is parked in the queue, its claim is made
    const others = await Promise.all(Array.from({ length: 19 },
      () => submit(base, { rows: rowsOf("I-1") }, acme)));
    proceed.open();
    const ids = new Set(await Promise.all([await first, ...others].map(idOf)));
    assert.deepEqual([ids.size, calls], [1, 1]);
    await queue.drain();
    assert.equal(placed(app).length, 1);
  });

test("keys are per tenant, and a job of another tenant is a 404", limit, async (t) => {
  const { base } = await startJobs(t);
  const mine = await idOf(await submit(base, { rows: rowsOf("I-1") }, acme));
  const theirs = await idOf(await submit(base, { rows: rowsOf("I-1") }, globex));
  assert.notEqual(theirs, mine); // the same key text, another tenant: another claim
  assert.equal((await status(base, mine, globex)).status, 404);
  assert.equal((await status(base, mine)).status, 200);
});

test("a missing or malformed key is a 400 before anything is queued", limit,
  async (t) => {
    const { base, queue } = await startJobs(t);
    const add = queue.add.bind(queue);
    let adds = 0;
    queue.add = ((...args: Parameters<typeof add>) => {
      adds += 1;
      return add(...args);
    }) as typeof queue.add;
    const rule = "Idempotency-Key must be 8 to 64 letters, digits, - or _";
    const wrong: [string | null, string][] = [["short", rule], ["1234567", rule],
      ["has spaces in it", rule], ["x".repeat(65), rule],
      [null, "Invalid input: expected string, received undefined"]];
    for (const [key, message] of wrong) {
      const res = await submit(base, { rows: rowsOf("I-1") }, acme, key);
      assert.deepEqual([res.status, ((await res.json()) as { error: object }).error],
        [400, { code: "INVALID_INPUT", message }]);
    }
    assert.equal(adds, 0);
    // the limits themselves are valid, and so are an underscore, a 9 and a hyphen
    for (const key of ["12345678", "x".repeat(64), "Az_09-Az_9"]) {
      assert.equal((await submit(base, { rows: rowsOf(`K-${key.length}`) }, acme, key))
        .status, 202);
    }
    assert.equal(adds, 3);
  });

test("a bad row fails the job with the row's message and stores none of the rows",
  limit, async (t) => {
    const { base, queue } = await startJobs(t);
    const rows = [order("I-1"), { ...order("I-2"), currency: "euro" }, order("I-3")];
    const accepted = await submit(base, { rows }, acme);
    assert.equal(accepted.status, 202); // accepted is not succeeded
    const id = await idOf(accepted);
    await queue.drain();
    const view = await viewOf(await status(base, id));
    assert.deepEqual([view["status"], view["attempts"]], ["failed", 1]);
    assert.match(String(view["error"]), /currency|supplier/i);
    const list = await fetch(`${base}/orders`, { headers: acme });
    assert.deepEqual(((await list.json()) as { items: unknown[] }).items, []);
  });

test("a ref twice in one import fails the job and stores none, like the batch route",
  limit, async (t) => {
    const { base, queue } = await startJobs(t);
    const rows = rowsOf("D-1", "D-2", "D-1");
    const id = await idOf(await submit(base, { rows }, acme));
    await queue.drain();
    assert.deepEqual(await viewOf(await status(base, id)),
      { id, status: "failed", attempts: 1, error: "ref D-1 is twice" });
    const list = await fetch(`${base}/orders`, { headers: acme });
    assert.deepEqual(((await list.json()) as { items: unknown[] }).items, []);
  });

test("a retryable failure is retried and the job succeeds on its second try", limit,
  async (t) => {
    const { base, queue, moduleRef } = await startJobs(t);
    const adapter = moduleRef.get<OrderRepository>(ORDER_ADAPTER);
    const putAll = adapter.putAll.bind(adapter);
    let calls = 0;
    adapter.putAll = async (orders) => {
      calls += 1;
      if (calls === 1) throw new AppError("SAVE_FAILED", "busy", { retryable: true });
      return putAll(orders);
    };
    const id = await idOf(await submit(base, { rows: rowsOf("I-1") }, acme));
    await queue.drain();
    assert.deepEqual(await viewOf(await status(base, id)),
      { id, status: "succeeded", attempts: 2, stored: 1 });
  });

test("a write that fails in the middle of the import stores none: one unit", limit,
  async (t) => {
    const app = await startJobs(t);
    const adapter = app.moduleRef.get<OrderRepository>(ORDER_ADAPTER);
    const putAll = adapter.putAll.bind(adapter);
    adapter.putAll = async (orders) => {
      if (orders.some((o) => o.ref === "I-2")) {
        throw new AppError("SAVE_FAILED", "disk full");
      }
      return putAll(orders);
    };
    const id = await idOf(await submit(app.base, { rows: rowsOf("I-1", "I-2", "I-3") },
      acme));
    await app.queue.drain();
    assert.deepEqual(await viewOf(await status(app.base, id)),
      { id, status: "failed", attempts: 1, error: "disk full" });
    const list = await fetch(`${app.base}/orders`, { headers: acme });
    assert.deepEqual(((await list.json()) as { items: unknown[] }).items, []);
    assert.equal(placed(app).length, 0); // the row is logged after the commit only
  });

test("the feed serves pages of 100 rows and the last page has no cursor", limit,
  async () => {
    const rows = Array.from({ length: 250 }, (_, i) => i);
    const feed = feedOf(rows);
    const first = await feed.fetchPage(undefined);
    const second = await feed.fetchPage(first.nextCursor);
    const third = await feed.fetchPage(second.nextCursor);
    assert.deepEqual([first.orders.length, first.nextCursor, second.orders[0],
      second.nextCursor, third.orders.length, third.nextCursor],
    [100, "100", 100, "200", 50, undefined]);
    assert.equal((await feedOf(rows.slice(0, 100)).fetchPage(undefined)).nextCursor,
      undefined); // exactly one full page: nothing follows it
  });

test("a 250-row import is read in pages and stores every row", limit, async (t) => {
  const { base, queue } = await startJobs(t);
  const many = Array.from({ length: 250 }, (_, i) => order(`M-${i}`));
  const id = await idOf(await submit(base, { rows: many }, acme));
  await queue.drain();
  assert.deepEqual(await viewOf(await status(base, id)),
    { id, status: "succeeded", attempts: 1, stored: 250 });
});

test("bad bodies are 400, unknown ids and `batch` are 404, other methods are 405",
  limit, async (t) => {
    const { base } = await startJobs(t);
    assert.equal((await submit(base, { rows: [] }, acme)).status, 400);
    assert.equal((await submit(base, { rows: [5] }, acme)).status, 400); // not an object
    const rows = (length: number) => ({ rows: Array.from({ length }, () => ({})) });
    // 1000 rows are accepted: each row is checked by the job, not here
    assert.equal((await submit(base, rows(1000), acme)).status, 202);
    assert.equal((await submit(base, rows(1001), acme, "other-key-01")).status, 400);
    assert.equal((await submit(base, { nothing: true }, acme)).status, 400);
    assert.equal((await status(base, "no-such-job")).status, 404);
    assert.equal((await status(base, "batch")).status, 404); // an id is never a word
    const wrong = await fetch(`${base}/imports`, { headers: acme });
    assert.deepEqual([wrong.status, wrong.headers.get("allow")], [405, "POST"]);
    const put = await fetch(`${base}/imports/some-id`, { method: "PUT", headers: acme });
    assert.deepEqual([put.status, put.headers.get("allow")], [405, "GET"]);
  });

test("a queue that refuses the job gives the key back: the retry is accepted", limit,
  async (t) => {
    const { base, queue } = await startJobs(t);
    const add = queue.add.bind(queue);
    let refuse = true;
    queue.add = (async (...args: Parameters<typeof add>) => {
      if (refuse) {
        refuse = false;
        throw new Error("queue down");
      }
      return add(...args);
    }) as typeof queue.add;
    const first = await submit(base, { rows: rowsOf("I-1") }, acme);
    assert.equal(first.status, 500);
    const retry = await submit(base, { rows: rowsOf("I-1") }, acme);
    assert.deepEqual([retry.status, retry.headers.get("idempotent-replayed")],
      [202, null]);
  });

test("the status route shows import jobs only: a receipt job's id is a 404", limit,
  async (t) => {
    const { base, queue } = await startJobs(t);
    await fetch(`${base}/orders`, { method: "POST", headers: { ...json, ...acme },
      body: JSON.stringify(order("PO-1")) });
    await queue.drain();
    // the receipt job of the order above is the queue's first job, "job-1"
    assert.equal((await queue.get("job-1"))?.name, "order-receipt");
    assert.equal((await status(base, "job-1")).status, 404);
  });

test("the real root module reads the JSON body of POST /imports", limit, async (t) => {
  // AppModule mounts its own parser: Nest's is off, as in the host (Section 5.5.12)
  const { logger } = rowsLogger();
  const app = await NestFactory.create(
    AppModule.register({ env: { API_TOKEN: TOKEN }, logger, adapter: "memory",
      jobs: { queue: FAST } }),
    { logger: false, abortOnError: false, bodyParser: false });
  t.after(() => app.close());
  await app.listen(0, "127.0.0.1");
  const { port } = app.getHttpServer().address() as { port: number };
  const base = `http://127.0.0.1:${port}`;
  const res = await submit(base, { rows: rowsOf("I-1") }, acme);
  assert.equal(res.status, 202);
  const id = await idOf(res);
  await app.get(JOB_QUEUE).drain();
  assert.deepEqual(await viewOf(await status(base, id)),
    { id, status: "succeeded", attempts: 1, stored: 1 });
});
