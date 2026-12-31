// file: examples/5.8/queue-run.mts
// The queue of Section 5.8.3 at work: the concurrency limit, a retried job, a failed
// list and drain(). No clock is read: the output is counters and recorded orders.
import { setImmediate as tick } from "node:timers/promises";
import { AppError } from "../../acme-orders/src/index.mts";
import { createMemoryQueue } from "./queue-cut.mts";

const options = { concurrency: 3, attempts: 3, baseDelayMs: 1, maxDelayMs: 4 };
const retryable = (message: string) =>
  new AppError("SUPPLIER_UNAVAILABLE", message, { retryable: true });

// 1. Eight jobs, three loops: how many run at once?
const wide = createMemoryQueue(options);
let running = 0;
let most = 0;
let finished = 0;
wide.process("work", async () => {
  running += 1;
  most = Math.max(most, running);
  await tick();
  await tick();
  running -= 1;
  finished += 1;
});
for (let n = 0; n < 8; n += 1) await wide.add("work", n);
await wide.drain();
console.log(`most at once: ${most}, finished: ${finished}`);

// 2. A job that fails twice with a retryable error, then succeeds.
const queue = createMemoryQueue(options);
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

// 3. A permanent error fails at once; a retryable one fails after the last try.
await queue.add("bad", {}, { jobId: "bad-1" });
await queue.add("down", {}, { jobId: "down-1" });
await queue.drain();
for (const job of await queue.failed()) {
  console.log(`failed ${job.id}: attempts ${job.attempts}, "${job.failedReason}"`);
}

// 4. drain() on an idle queue resolves at once; close() ends the loops.
await queue.drain();
await queue.close();
await wide.close();
console.log("drain on an idle queue: resolved");
