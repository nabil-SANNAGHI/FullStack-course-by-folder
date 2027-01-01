// file: acme-orders/api-nest/test/memory-queue.test.mts
// The in-memory JobQueue adapter on its own: concurrency, retries and their backoff, the
// failed list, drain, close, and the context a job runs in. No Nest, no HTTP, no sleep:
// a gate holds a job, and the backoff is read from a mocked setTimeout.
import assert from "node:assert/strict";
import { AsyncLocalStorage } from "node:async_hooks";
import { test } from "node:test";
import type { TestContext } from "node:test";
import { AppError } from "acme-orders";
import type { JobQueue } from "../src/jobs/job-queue.mts";
import { createMemoryQueue } from "../src/jobs/memory-queue.mts";
import type { MemoryQueueOptions } from "../src/jobs/memory-queue.mts";
import { flush, gate } from "./jobs-helpers.mts";

const limit = { timeout: 30_000 };
const base: MemoryQueueOptions = { concurrency: 2, attempts: 3, baseDelayMs: 1,
  maxDelayMs: 2, random: () => 1 };
const retryable = (message = "down") =>
  new AppError("SUPPLIER_UNAVAILABLE", message, { retryable: true });

// A queue that is closed when the test ends, whatever the result.
function build(t: TestContext, options: Partial<MemoryQueueOptions> = {}): JobQueue {
  const queue = createMemoryQueue({ ...base, ...options });
  t.after(() => queue.close());
  return queue;
}

test("a job runs once and keeps its result", limit, async (t) => {
  const queue = build(t);
  queue.process("double", async (job) => (job.data as { n: number }).n * 2);
  const added = await queue.add("double", { n: 21 });
  assert.deepEqual([added.id, added.state, added.attempts], ["job-1", "waiting", 0]);
  await queue.drain();
  const done = await queue.get(added.id);
  assert.deepEqual([done?.state, done?.result, done?.attempts], ["completed", 42, 1]);
  assert.equal(added.state, "waiting"); // what add() returned is a snapshot, not the job
});

test("no more than `concurrency` jobs run at the same time", limit, async (t) => {
  const queue = build(t);
  const hold = gate();
  let started = 0;
  queue.process("hold", async () => { started += 1; await hold.opened; });
  const ids = [];
  for (let n = 0; n < 5; n += 1) ids.push((await queue.add("hold", n)).id);
  await flush();
  assert.equal(started, 2);
  assert.deepEqual(await Promise.all(ids.map(async (id) => (await queue.get(id))?.state)),
    ["active", "active", "waiting", "waiting", "waiting"]);
  hold.open();
  await queue.drain();
  assert.equal(started, 5);
});

test("a retryable error is tried again after the backoff, then the job completes",
  limit, async (t) => {
    t.mock.timers.enable({ apis: ["setTimeout"] });
    const queue = build(t, { baseDelayMs: 10, maxDelayMs: 15 });
    let tries = 0;
    queue.process("flaky", async () => {
      tries += 1;
      if (tries < 3) throw retryable();
      return "ok";
    });
    const { id } = await queue.add("flaky", {});
    // random() is 1: the waits are 10 ms, then 20 ms cut to the 15 ms cap (Section 1.7.6)
    const afterTick = async (ms: number): Promise<number> => {
      t.mock.timers.tick(ms);
      await flush();
      return tries;
    };
    await flush();
    assert.deepEqual([tries, await afterTick(9), await afterTick(1)], [1, 1, 2]);
    assert.deepEqual([await afterTick(14), await afterTick(1)], [2, 3]);
    await queue.drain();
    const done = await queue.get(id);
    assert.deepEqual([done?.state, done?.attempts, done?.result], ["completed", 3, "ok"]);
  });

test("an error that is not retryable fails the job at once, with its reason", limit,
  async (t) => {
    const queue = build(t);
    let calls = 0;
    queue.process("bad", async () => {
      calls += 1;
      throw new AppError("INVALID_INPUT", "row 7 is wrong");
    });
    const { id } = await queue.add("bad", {});
    await queue.drain();
    assert.equal(calls, 1);
    assert.deepEqual((await queue.failed()).map((j) => [j.id, j.state, j.attempts,
      j.failedReason]), [[id, "failed", 1, "row 7 is wrong"]]);
  });

test("when every try fails the job is failed with the last reason", limit, async (t) => {
  const queue = build(t);
  let tries = 0;
  queue.process("down", async () => {
    tries += 1;
    throw retryable(`down on try ${tries}`);
  });
  const { id } = await queue.add("down", {});
  await queue.drain();
  const failed = await queue.get(id);
  assert.deepEqual([failed?.state, failed?.attempts, failed?.failedReason],
    ["failed", 3, "down on try 3"]);
  assert.deepEqual((await queue.failed()).map((j) => j.id), [id]);
});

test("a job with no handler fails and does not stop the queue", limit, async (t) => {
  const queue = build(t);
  queue.process("known", async () => "fine");
  const lost = await queue.add("unknown", {});
  const kept = await queue.add("known", {});
  await queue.drain();
  const failed = await queue.get(lost.id);
  assert.deepEqual([failed?.state, failed?.failedReason],
    ["failed", "no handler for job unknown"]);
  assert.equal((await queue.get(kept.id))?.state, "completed");
});

test("drain resolves at once when idle, and only after the last job", limit,
  async (t) => {
    const queue = build(t);
    await queue.drain();
    const holds = [gate(), gate(), gate()];
    let finished = 0;
    queue.process("job", async (job) => {
      await holds[job.data as number]?.opened;
      finished += 1;
    });
    for (let n = 0; n < 3; n += 1) await queue.add("job", n);
    let drained = false;
    const waiting = queue.drain().then(() => { drained = true; });
    holds[0]?.open();
    holds[1]?.open();
    await flush();
    assert.deepEqual([drained, finished], [false, 2]); // the third job is still held
    holds[2]?.open();
    await waiting;
    assert.deepEqual([drained, finished], [true, 3]);
  });

test("the same job id is added once: the second add returns the first job", limit,
  async (t) => {
    const queue = build(t);
    let runs = 0;
    queue.process("once", async () => { runs += 1; });
    const first = await queue.add("once", { n: 1 }, { jobId: "k-1" });
    const second = await queue.add("once", { n: 2 }, { jobId: "k-1" });
    await queue.drain();
    assert.deepEqual([second.id, second.data, runs], ["k-1", { n: 1 }, 1]);
    assert.equal(first.id, second.id);
  });

test("close lets the running job finish, leaves the waiting ones, refuses new ones",
  limit, async (t) => {
    const queue = build(t, { concurrency: 1 });
    const started = gate();
    const release = gate();
    queue.process("hold", async () => { started.open(); await release.opened; });
    const running = await queue.add("hold", {});
    const waiting = await queue.add("hold", {});
    await started.opened;
    let closed = false;
    const closing = queue.close().then(() => { closed = true; });
    await flush();
    assert.equal(closed, false); // the running job holds the close
    release.open();
    await closing;
    assert.equal((await queue.get(running.id))?.state, "completed");
    assert.equal((await queue.get(waiting.id))?.state, "waiting");
    await assert.rejects(queue.add("hold", {}), /closed/);
  });

test("drain ends with a close that is under way, and after it with jobs left waiting",
  limit, async (t) => {
    const queue = build(t, { concurrency: 1 });
    const started = gate();
    const release = gate();
    queue.process("hold", async () => { started.open(); await release.opened; });
    await queue.add("hold", 1);
    await queue.add("hold", 2); // never taken: the queue closes first
    await started.opened;
    let early = false;
    let late = false;
    const draining = queue.drain().then(() => { early = true; });
    const closing = queue.close();
    const drainingLate = queue.drain().then(() => { late = true; }); // after close()
    await flush();
    assert.deepEqual([early, late], [false, false]); // the running job holds both
    release.open();
    await Promise.all([draining, drainingLate, closing]);
    await queue.drain(); // the waiting job will never run: this does not wait for it
    assert.deepEqual([early, late], [true, true]);
  });

test("a job runs in no caller's context: the producer's store is not visible", limit,
  async (t) => {
    const queue = build(t);
    const store = new AsyncLocalStorage<string>();
    queue.process("who", async () => store.getStore());
    const added = await store.run("t-acme", () => queue.add("who", {}));
    await queue.drain();
    assert.equal((await queue.get(added.id))?.result, undefined);
  });

test("close ends the wait between two tries: the job fails with the closing reason",
  limit, async (t) => {
    const queue = build(t, { baseDelayMs: 60_000, maxDelayMs: 60_000 });
    const tried = gate();
    queue.process("down", async () => {
      tried.open();
      throw retryable();
    });
    const { id } = await queue.add("down", {});
    await tried.opened;
    await flush(); // the first try failed: the queue now waits 60 s before the second
    await queue.close();
    const job = await queue.get(id);
    assert.deepEqual([job?.state, job?.attempts, job?.failedReason],
      ["failed", 1, "the queue is closing"]);
  });
