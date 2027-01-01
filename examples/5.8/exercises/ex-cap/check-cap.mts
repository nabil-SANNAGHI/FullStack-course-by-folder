// file: examples/5.8/exercises/ex-cap/check-cap.mts
// Usage: see run-all.sh. SOLUTION=1 checks solutions/ex-cap. A gate holds the first job
// (running, so not waiting); no timer and no clock is read.
import { finish, gate, load, test } from "../harness.mts";

type Exercise = typeof import("./capped-queue.mts");
const { createCappedQueue, QueueFullError } =
  await load<Exercise>(import.meta.dirname, "capped-queue.mjs");

const base = { concurrency: 1, attempts: 1, baseDelayMs: 1, maxDelayMs: 1 } as const;

// A queue whose only worker is busy with the job "h" until `release.open()`.
async function busy(maxWaiting?: number) {
  const queue = createCappedQueue(
    maxWaiting === undefined ? base : { ...base, maxWaiting });
  const release = gate();
  const started = gate();
  const ran: string[] = [];
  queue.process("hold", async (job) => {
    started.open();
    await release.opened;
    ran.push(job.id);
  });
  queue.process("work", async (job) => { ran.push(job.id); });
  await queue.add("hold", {}, { jobId: "h" });
  await started.opened; // the loop has taken "h": it is running, not waiting
  return { queue, release, ran };
}
async function finishAll(x: Awaited<ReturnType<typeof busy>>): Promise<void> {
  x.release.open();
  await x.queue.drain();
}
const refused = (work: Promise<unknown>): Promise<boolean> =>
  work.then(() => false, (error: unknown) => error instanceof QueueFullError);

await test("jobs up to the cap wait; the running job does not count", async () => {
  const x = await busy(2);
  const first = await x.queue.add("work", {}, { jobId: "w1" });
  const second = await x.queue.add("work", {}, { jobId: "w2" });
  await finishAll(x);
  return first.state === "waiting" && first.attempts === 0
    && second.state === "waiting" && x.ran.join() === "h,w1,w2";
});

await test("the add that does not fit is refused with QueueFullError", async () => {
  const x = await busy(2);
  await x.queue.add("work", {}, { jobId: "w1" });
  await x.queue.add("work", {}, { jobId: "w2" });
  const three = await refused(x.queue.add("work", {}, { jobId: "w3" }));
  const error = await x.queue.add("work", {}).catch((e: unknown) => e);
  await finishAll(x);
  return three && error instanceof QueueFullError && error.maxWaiting === 2
    && error.name === "QueueFullError";
});

await test("a refused job is stored nowhere and never runs", async () => {
  const x = await busy(1);
  await x.queue.add("work", {}, { jobId: "w1" });
  await refused(x.queue.add("work", {}, { jobId: "w2" }));
  const stored = await x.queue.get("w2");
  await finishAll(x);
  return stored === undefined && x.ran.join() === "h,w1"
    && (await x.queue.failed()).length === 0;
});

await test("a job id that exists is returned, not refused, when full", async () => {
  const x = await busy(1);
  await x.queue.add("work", {}, { jobId: "w1" });
  const again = await x.queue.add("work", {}, { jobId: "w1" });
  const running = await x.queue.add("hold", {}, { jobId: "h" });
  await finishAll(x);
  return again.id === "w1" && running.id === "h" && x.ran.join() === "h,w1";
});

await test("room comes back when a job leaves the list", async () => {
  const x = await busy(1);
  await x.queue.add("work", {}, { jobId: "w1" });
  await finishAll(x);
  await x.queue.add("work", {}, { jobId: "w2" });
  await x.queue.drain();
  return x.ran.join() === "h,w1,w2";
});

await test("without maxWaiting there is no cap", async () => {
  const x = await busy();
  for (let i = 0; i < 30; i += 1) await x.queue.add("work", {});
  await finishAll(x);
  return x.ran.length === 31;
});

await test("a refused add does not use up a generated id", async () => {
  const x = await busy(1);
  await x.queue.add("work", {}); // job-1
  await refused(x.queue.add("work", {}));
  await finishAll(x);
  const next = await x.queue.add("work", {});
  await x.queue.drain();
  return next.id === "job-2";
});

await test("a closed queue says it is closed, not that it is full", async () => {
  const x = await busy(1);
  await x.queue.add("work", {}, { jobId: "w1" });
  const closing = x.queue.close();
  x.release.open();
  await closing;
  const error = await x.queue.add("work", {}, { jobId: "w2" })
    .catch((e: unknown) => e);
  return error instanceof Error && !(error instanceof QueueFullError)
    && error.message === "the queue is closed";
});

finish("the queue refuses the add that does not fit, and nothing else",
  "ex-cap: refuse a new job when maxWaiting jobs are waiting");
