// file: examples/5.8/close-run.mts
// What close() does to the queue of Section 5.8.3: the running job finishes, a waiting
// job stays waiting, a new add() is refused. One loop, so the second job waits. A
// promise gate holds the first job; no clock is read.
import { setImmediate as tick } from "node:timers/promises";
import { createMemoryQueue } from "./queue-cut.mts";

const queue = createMemoryQueue({
  concurrency: 1, attempts: 1, baseDelayMs: 1, maxDelayMs: 1,
});
let release: () => void = () => undefined;
const gate = new Promise<void>((resolve) => { release = resolve; });
let started: () => void = () => undefined;
const running = new Promise<void>((resolve) => { started = resolve; });
queue.process("work", async () => {
  started();
  await gate;
});
const first = await queue.add("work", 1);
const second = await queue.add("work", 2);
await running;

const closing = queue.close();
const settled = (): Promise<string> =>
  Promise.race([closing.then(() => "resolved"), tick().then(() => "pending")]);
console.log(`close() while job 1 runs: ${await settled()}`);
const refused = await queue.add("work", 3).catch((e: Error) => e.message);
console.log(`add() after close(): ${refused}`);
release();
await closing;
console.log(`close() after the gate opens: ${await settled()}`);
console.log(`job 1: ${(await queue.get(first.id))?.state}`);
console.log(`job 2: ${(await queue.get(second.id))?.state}`);
