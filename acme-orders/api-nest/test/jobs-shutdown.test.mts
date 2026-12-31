// file: acme-orders/api-nest/test/jobs-shutdown.test.mts
// Closing the app (Section 5.8.10): the queue closes in onModuleDestroy, before the data
// module closes its database, so a running import finishes against an open database;
// jobs still waiting are left, and the lock file's handle is closed.
import "reflect-metadata";
import assert from "node:assert/strict";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import type { TestContext } from "node:test";
import { JOB_QUEUE, ORDER_ADAPTER } from "../src/tokens.mts";
import type { OrderRepository } from "../src/data/order-repository.mts";
import { JobsCloser } from "../src/jobs/jobs.module.mts";
import { createMemoryQueue } from "../src/jobs/memory-queue.mts";
import { order, tempDir } from "./helpers.mts";
import { FAST, flush, gate, startJobs } from "./jobs-helpers.mts";
import type { Gate } from "./jobs-helpers.mts";
import { acme } from "./tenant-helpers.mts";

const limit = { timeout: 30_000 };
const one = { queue: { ...FAST, concurrency: 1, attempts: 1 } };

// Opens the gates when the test ends, before the app closes (hooks run in the order they
// are registered): a failed assertion must not leave a job held, as close() waits for it.
const opens = (t: TestContext, ...gates: Gate[]): void =>
  t.after(() => { for (const g of gates) g.open(); });

test("app.close() waits for a running import: it succeeds against an open database",
  limit, async (t) => {
    const [inside, write] = [gate(), gate()];
    opens(t, write);
    const app = await startJobs(t, { adapter: "sqlite", jobs: one });
    const adapter = app.moduleRef.get<OrderRepository>(ORDER_ADAPTER);
    const putAll = adapter.putAll.bind(adapter);
    adapter.putAll = async (orders) => {
      inside.open();
      await write.opened; // the close arrives while this write is still to come
      return putAll(orders);
    };
    const res = await fetch(`${app.base}/imports`, { method: "POST", headers: { ...acme,
      "content-type": "application/json", "idempotency-key": "shutdown-key-1" },
    body: JSON.stringify({ rows: [order("S-1")] }) });
    const { id } = (await res.json()) as { id: string };
    await inside.opened;
    let closed = false;
    const closing = app.moduleRef.close().then(() => { closed = true; });
    await flush();
    assert.equal(closed, false); // the close waits for the running job
    write.open();
    await closing;
    const job = await app.queue.get(id);
    assert.deepEqual([job?.state, job?.failedReason, job?.result],
      ["completed", undefined, { stored: 1 }]);
  });

test("after the close a waiting job stays waiting and the queue refuses a new one",
  limit, async (t) => {
    const [started, release] = [gate(), gate()];
    opens(t, release);
    const app = await startJobs(t, { jobs: one });
    const queue = app.moduleRef.get(JOB_QUEUE);
    queue.process("hold", async () => { started.open(); await release.opened; });
    await queue.add("hold", {});
    const waiting = await queue.add("hold", {});
    await started.opened;
    const closing = app.moduleRef.close();
    await flush(); // the queue's hook has run; the running job is not yet let go
    release.open();
    await closing;
    assert.equal((await queue.get(waiting.id))?.state, "waiting");
    await assert.rejects(queue.add("hold", {}), /closed/);
  });

test("the app's close also closes the lock file's handle, once", limit, async (t) => {
  const lockFile = path.join(await tempDir(t), "locks.sqlite");
  const original = DatabaseSync.prototype.close;
  const timeouts: unknown[] = []; // the busy timeout of each handle that is closed
  const closes = t.mock.method(DatabaseSync.prototype, "close",
    function (this: DatabaseSync) {
      timeouts.push({ ...this.prepare("PRAGMA busy_timeout").get() });
      return original.call(this);
    });
  const app = await startJobs(t, { jobs: { ...one, lockFile } });
  assert.equal(closes.mock.callCount(), 0);
  await app.moduleRef.close();
  // the data module is in memory: only the lock's handle, opened with a 2 s busy timeout
  assert.deepEqual([closes.mock.callCount(), timeouts], [1, [{ timeout: 2000 }]]);
});

test("the closer is harmless twice: with no lock file, and with a handle closed", limit,
  async () => {
    const queue = createMemoryQueue(FAST);
    const bare = new JobsCloser(queue, undefined);
    await bare.onModuleDestroy();
    await bare.onModuleDestroy();
    await assert.rejects(queue.add("x", {}), /closed/);
    const db = new DatabaseSync(":memory:");
    const closer = new JobsCloser(createMemoryQueue(FAST), db);
    await closer.onModuleDestroy();
    assert.equal(db.isOpen, false);
    await closer.onModuleDestroy(); // the handle is closed already: nothing to do
  });
