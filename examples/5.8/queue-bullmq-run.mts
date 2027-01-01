// file: examples/5.8/queue-bullmq-run.mts
// The BullMQ adapter of Section 5.8.9 against a throwaway redis-server (REDIS_PORT is set
// by probe-bullmq.sh). Part 2 is the scenarios of queue-run.mts. Output is
// counters and recorded orders, never a clock or a generated id.
import { Queue, Worker } from "bullmq";
import { setTimeout as sleep } from "node:timers/promises";
import { AppError } from "../../acme-orders/src/index.mts";
import { createBullQueue } from "./queue-bullmq.mts";
import { createMemoryQueue } from "./queue-cut.mts";

const connection = { host: "127.0.0.1", port: Number(process.env["REDIS_PORT"]) };
const run = String(process.pid); // a queue name per run: Redis starts empty anyway
const options = { concurrency: 3, attempts: 3, baseDelayMs: 1 };
const bull = (name: string) =>
  createBullQueue({ name: `${name}-${run}`, connection, ...options });
const retryable = (message: string) =>
  new AppError("SUPPLIER_UNAVAILABLE", message, { retryable: true });

// 1. A restart: the memory queue forgets a waiting job, Redis keeps it.
const memory = createMemoryQueue({ ...options, maxDelayMs: 4 });
await memory.add("work", 1, { jobId: "import-1" });
await memory.close();
const reborn = createMemoryQueue({ ...options, maxDelayMs: 4 });
console.log(`memory, after a restart: ${(await reborn.get("import-1"))?.state}`);
await reborn.close();
const before = bull("restart");
await before.add("work", 1, { jobId: "import-1" });
await before.close(); // no worker was ever started: the job waited
const after = bull("restart");
console.log(`bullmq, new process: ${(await after.get("import-1"))?.state}`);
after.process("work", async () => "ok");
await after.drain();
console.log(`bullmq, once a worker runs: ${(await after.get("import-1"))?.state}`);
await after.close();

// 2. The scenarios of queue-run.mts, on the same port.
const wide = bull("wide");
let running = 0;
let most = 0;
let finished = 0;
for (let n = 0; n < 8; n += 1) await wide.add("work", n); // all waiting first
wide.process("work", async () => {
  running += 1;
  most = Math.max(most, running);
  await sleep(30); // long enough for the other loops to take their jobs
  running -= 1;
  finished += 1;
});
await wide.drain();
console.log(`most at once: ${most}, finished: ${finished}`);

const queue = bull("flaky");
const tries: string[] = [];
queue.process("flaky", async () => {
  tries.push(`try ${tries.length + 1}`);
  if (tries.length < 3) throw retryable("supplier down");
  return "ok";
});
queue.process("bad", async () => {
  throw new AppError("INVALID_INPUT", "row 7 is wrong");
});
let calls = 0;
queue.process("down", async () => {
  calls += 1;
  throw retryable(`down on try ${calls}`);
});
const flaky = await queue.add("flaky", {}, { jobId: "flaky-1" });
await queue.drain();
const done = await queue.get(flaky.id);
console.log(`${tries.join(", ")}; ${done?.state}, attempts ${done?.attempts}`);
await queue.add("bad", {}, { jobId: "bad-1" });
await queue.add("down", {}, { jobId: "down-1" });
await queue.drain();
const failed = [...(await queue.failed())].sort((a, b) => a.id.localeCompare(b.id));
for (const job of failed) {
  console.log(`failed ${job.id}: attempts ${job.attempts}, "${job.failedReason}"`);
}
await queue.drain();
console.log("drain on an idle queue: resolved");

// 3. The id "<tenant>:<key>" of Section 5.6: BullMQ refuses it, the adapter hashes it.
const raw = new Queue(`raw-${run}`, { connection });
try {
  await raw.add("import", {}, { jobId: "t-acme:key-1" });
} catch (error: unknown) {
  console.log(`BullMQ: ${(error as Error).message}`);
}
const first = await queue.add("flaky", {}, { jobId: "t-acme:key-1" });
const second = await queue.add("flaky", {}, { jobId: "t-acme:key-1" });
console.log(`hashed id, twice: same job ${first.id === second.id}`);

// 4. BullMQ's own drain() deletes waiting jobs; ours (above) waits until idle.
await raw.addBulk([{ name: "a", data: {} }, { name: "b", data: {} }]);
const waiting = async () => (await raw.getJobCounts("waiting"))["waiting"];
console.log(`waiting: ${await waiting()}`);
await raw.drain();
console.log(`waiting after BullMQ queue.drain(): ${await waiting()}`);

// 5. A job scheduler: one entry per key, however often it is upserted; the job it makes
// goes to the handler registered on the port.
let exports = 0;
queue.process("export", async () => {
  exports += 1;
});
await raw.close();
const clock = new Queue(`flaky-${run}`, { connection });
await clock.upsertJobScheduler("nightly", { every: 20 }, { name: "export" });
await clock.upsertJobScheduler("nightly", { every: 20 }, { name: "export" });
while (exports < 3) await sleep(5);
console.log(`schedulers: ${(await clock.getJobSchedulers()).length}, runs: 3 or more`);
await clock.removeJobScheduler("nightly");
await clock.close();
await wide.close();
await queue.close();

// 6. No Redis there: the worker emits "error" and keeps trying; the adapter says nothing.
const lost = new Worker(`lost-${run}`, async () => 0, {
  connection: { host: "127.0.0.1", port: 1, retryStrategy: () => null },
});
const code = await new Promise((resolve) => lost.once("error", (e) => resolve(
  (e as { code?: string }).code,
)));
console.log(`worker with no Redis: error ${String(code)}`);
await lost.close(true).catch(() => undefined);
