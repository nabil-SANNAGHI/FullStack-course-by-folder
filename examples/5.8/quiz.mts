// file: examples/5.8/quiz.mts
// The 5.8.15 quiz: one program, one line of output for each of the nine items. It uses
// the queue and the lock of Chapter 5.8; no port, no file, no clock (a counter is the
// clock of the lock). Usage (repository root): node examples/5.8/quiz.mts
import { setImmediate as tick } from "node:timers/promises";
import { AppError } from "../../acme-orders/src/index.mts";
import { createMemoryLock } from "./job-lock.mts";
import { createMemoryQueue } from "./queue-cut.mts";

const options = { concurrency: 2, attempts: 3, baseDelayMs: 1, maxDelayMs: 2 };
const lines: string[] = [];
const say = (n: number, text: string): void => {
  lines[n] = `${n} ${text}`;
};

// 1 to 5: a queue with two loops.
const queue = createMemoryQueue(options);
let running = 0;
let most = 0;
queue.process("work", async () => {
  running += 1;
  most = Math.max(most, running);
  await tick();
  running -= 1;
});
let down = 0;
queue.process("down", async () => {
  down += 1;
  throw new AppError("SUPPLIER_UNAVAILABLE", "down", { retryable: true });
});
let bad = 0;
queue.process("bad", async () => {
  bad += 1;
  throw new AppError("INVALID_INPUT", "row 7");
});
for (let n = 0; n < 5; n += 1) await queue.add("work", n);
await queue.drain();
say(1, String(most));
await queue.add("down", {}, { jobId: "d" });
await queue.add("bad", {}, { jobId: "b" });
await queue.drain();
say(2, String(down));
say(3, String(bad));
const first = await queue.add("work", 1, { jobId: "same" });
const again = await queue.add("work", 2, { jobId: "same" });
await queue.drain();
say(4, String(first.id === again.id && (await queue.get("same"))?.data === 1));
say(5, (await queue.get("d"))?.state ?? "?");

// 6 and 7: close() with one busy loop.
const small = createMemoryQueue({ ...options, concurrency: 1 });
let open: () => void = () => undefined;
const gate = new Promise<void>((resolve) => { open = resolve; });
let started: () => void = () => undefined;
const busy = new Promise<void>((resolve) => { started = resolve; });
small.process("work", async () => {
  started();
  await gate;
});
await small.add("work", 1);
const waiting = await small.add("work", 2);
await busy;
const closing = small.close();
say(7, await small.add("work", 3).then(() => "added", (e: Error) => e.message));
open();
await closing;
say(6, (await small.get(waiting.id))?.state ?? "?");
await queue.close();

// 8 and 9: a lease and a counter for a clock.
let now = 0;
const lock = createMemoryLock(() => now);
const a = await lock.acquire("nightly", 10);
say(8, String((await lock.acquire("nightly", 10)) !== undefined));
now = 11;
const b = await lock.acquire("nightly", 10);
await a?.release();
say(9, String((await lock.acquire("nightly", 10)) !== undefined));
await b?.release();
console.log(lines.filter(Boolean).join("\n"));
