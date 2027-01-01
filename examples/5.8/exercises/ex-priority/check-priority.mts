// file: examples/5.8/exercises/ex-priority/check-priority.mts
// Usage: see run-all.sh. SOLUTION=1 checks solutions/ex-priority. One worker is held
// by a gate while the jobs are added; the order they run in is then read. No timer.
import { finish, gate, load, test } from "../harness.mts";

type Exercise = typeof import("./priority-queue.mts");
const { createPriorityQueue } =
  await load<Exercise>(import.meta.dirname, "priority-queue.mjs");

type Add = readonly [id: string, priority?: number];

// The order in which the jobs ran: "h" holds the worker while the rest are added.
async function order(adds: readonly Add[], holdPriority?: number): Promise<string> {
  const queue = createPriorityQueue(
    { concurrency: 1, attempts: 1, baseDelayMs: 1, maxDelayMs: 1 });
  const release = gate();
  const started = gate();
  const ran: string[] = [];
  queue.process("hold", async (job) => {
    started.open();
    await release.opened;
    ran.push(job.id);
  });
  queue.process("work", async (job) => { ran.push(job.id); });
  await queue.add("hold", {}, holdPriority === undefined
    ? { jobId: "h" } : { jobId: "h", priority: holdPriority });
  await started.opened;
  for (const [id, priority] of adds) {
    const added = await queue.add("work", {}, priority === undefined
      ? { jobId: id } : { jobId: id, priority });
    if (added.state !== "waiting" || added.attempts !== 0) return "not waiting";
  }
  release.open();
  await queue.drain();
  return ran.join();
}

await test("without priorities the order is the order of the adds", async () =>
  (await order([["a"], ["b"], ["c"]])) === "h,a,b,c");

await test("a smaller number runs first; equal numbers keep their order", async () =>
  (await order([["a", 5], ["b", 1], ["c", 5], ["d", 1]])) === "h,b,d,a,c");

await test("six jobs of two priorities keep the order of the adds in each", async () =>
  (await order([["a", 1], ["b", 2], ["c", 1], ["d", 2], ["e", 1], ["f", 2]]))
    === "h,a,c,e,b,d,f");

await test("a job without a priority counts as 0, ahead of 1 and 3", async () =>
  (await order([["a", 3], ["b"], ["c", 1]])) === "h,b,c,a");

await test("a job id that exists is the same job, not a second one", async () =>
  (await order([["a", 2], ["a", 1], ["b"]])) === "h,b,a");

await test("a negative number is ahead of 0", async () =>
  (await order([["a"], ["b", -1], ["c", 0]])) === "h,b,a,c");

await test("a job that is running is not taken back by a later urgent one", async () =>
  (await order([["a", 0]], 99)) === "h,a");

await test("a later job of a smaller number jumps ahead of every waiting job", async () =>
  (await order([["a", 9], ["b", 8], ["c", 7], ["d", 1]])) === "h,d,c,b,a");

finish("the waiting list is kept in priority order",
  "ex-priority: take a smaller priority number first, equals in order");
