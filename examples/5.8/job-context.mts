// file: examples/5.8/job-context.mts
// What a job inherits (Section 5.8.4). The pump is a stand-in that starts each job from
// add(), so the job runs inside the producer's context. The loop queue is the one of
// Section 5.8.3. A handler that forgets runAsTenant is run against both.
import type { Job, JobHandler } from "./job-queue.mts";
import { createMemoryQueue } from "./queue-cut.mts";
import { asTenant, current, runAsTenant } from "./tenant-cut.mts";

function pump() {
  const handlers = new Map<string, JobHandler>();
  const runs: Promise<unknown>[] = [];
  return {
    process: (name: string, handler: JobHandler) => void handlers.set(name, handler),
    add: (name: string, data: unknown) =>
      void runs.push(handlers.get(name)?.({ id: "p", name, data }) ?? Promise.resolve()),
    drain: async () => void (await Promise.allSettled(runs)),
  };
}

const forgetful = async () => `sees ${current()}`;
const careful = async (job: Job) => runAsTenant(job, async () => `sees ${current()}`);
const options = { concurrency: 1, attempts: 3, baseDelayMs: 1, maxDelayMs: 4 };

const show = async (label: string, handler: JobHandler, tenant: string | undefined) => {
  for (const kind of ["pump", "loops"]) {
    const seen: string[] = [];
    const wrapped: JobHandler = async (job) => {
      try {
        seen.push(String(await handler(job)));
      } catch (error: unknown) {
        seen.push(error instanceof Error ? error.message : String(error));
      }
    };
    const queue = kind === "pump" ? pump() : createMemoryQueue(options);
    queue.process("receipt", wrapped);
    // a request for tenant acme adds a job for tenant globex (or for none)
    await asTenant("acme", async () => queue.add("receipt", { tenant }));
    await queue.drain();
    if ("close" in queue) await queue.close();
    console.log(`${label} on ${kind}: ${seen[0]}`);
  }
};

await show("forgetful, job for acme", forgetful, "acme");
await show("forgetful, job for globex", forgetful, "globex");
await show("careful, job for globex", careful, "globex");

// A job with no tenant fails for good: one try, never a default tenant.
const queue = createMemoryQueue(options);
queue.process("receipt", careful);
await queue.add("receipt", {}, { jobId: "no-tenant" });
await queue.drain();
for (const job of await queue.failed()) {
  const why = `attempts ${job.attempts}, "${job.failedReason}"`;
  console.log(`failed ${job.id}: ${job.state}, ${why}`);
}
await queue.close();
