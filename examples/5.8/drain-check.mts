// file: examples/5.8/drain-check.mts
// What drain() promises: after it resolves, every job added so far has settled. The
// queue module is an argument, so the same check runs on the queue of Section 5.8.3 and
// on the broken variant. One job is added; its state is read after the drain.
import { setImmediate as tick } from "node:timers/promises";
import type * as Cut from "./queue-cut.mts";

const path = process.argv[2] ?? "./queue-cut.mts";
const { createMemoryQueue } = (await import(path)) as typeof Cut;

const queue = createMemoryQueue({
  concurrency: 2, attempts: 3, baseDelayMs: 1, maxDelayMs: 4,
});
queue.process("work", async () => {
  await tick();
});
const added = await queue.add("work", 1);
await queue.drain();
console.log(`after drain: ${(await queue.get(added.id))?.state}`);
await queue.close();
