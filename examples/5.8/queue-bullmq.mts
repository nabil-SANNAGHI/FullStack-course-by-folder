// file: examples/5.8/queue-bullmq.mts
// The JobQueue port of Section 5.8.2 over BullMQ and Redis. Examples only: the lab's
// npm test needs no Redis. Where BullMQ and the port differ, the adapter bridges:
//  - BullMQ refuses a jobId with ":", so such an id is hashed;
//  - BullMQ's queue.drain() deletes waiting jobs, ours waits, so drain() polls counts;
//  - an error that is not retryable becomes an UnrecoverableError: no more tries.
import { Queue, UnrecoverableError, Worker } from "bullmq";
import type { ConnectionOptions, Job as BullJob } from "bullmq";
import { createHash } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";
import type {
  AddOptions, JobHandler, JobInfo, JobQueue, JobState,
} from "./job-queue.mts";

export interface BullQueueOptions {
  readonly name: string; // instances that share a name share its jobs
  readonly connection: ConnectionOptions;
  readonly concurrency: number;
  readonly attempts: number; // tries per job, the first included
  readonly baseDelayMs: number;
}

const bullId = (id: string): string =>
  id.includes(":") ? createHash("sha256").update(id).digest("hex").slice(0, 32) : id;

const known: Record<string, JobState> = {
  active: "active", completed: "completed", failed: "failed",
};

export function createBullQueue(options: BullQueueOptions): JobQueue {
  const { connection } = options;
  const queue = new Queue(options.name, { connection });
  const handlers = new Map<string, JobHandler>();
  let worker: Worker | undefined; // made by the first process(), so add() can come first

  async function info(job: BullJob): Promise<JobInfo> {
    return {
      id: job.id as string, name: job.name, data: job.data as unknown,
      state: known[await job.getState()] ?? "waiting", attempts: job.attemptsMade,
      ...(job.returnvalue === undefined ? {} : { result: job.returnvalue as unknown }),
      ...(job.failedReason === undefined ? {} : { failedReason: job.failedReason }),
    };
  }

  async function run(job: BullJob): Promise<unknown> {
    const handler = handlers.get(job.name);
    if (handler === undefined) {
      throw new UnrecoverableError(`no handler for ${job.name}`);
    }
    try {
      return await handler({ id: job.id as string, name: job.name, data: job.data });
    } catch (error: unknown) {
      if ((error as { retryable?: boolean }).retryable === true) throw error;
      const reason = error instanceof Error ? error.message : String(error);
      throw new UnrecoverableError(reason);
    }
  }

  return {
    async add<D>(name: string, data: D, add: AddOptions = {}) {
      const job = await queue.add(name, data, {
        attempts: options.attempts,
        backoff: { type: "exponential", delay: options.baseDelayMs },
        ...(add.jobId === undefined ? {} : { jobId: bullId(add.jobId) }),
      });
      return (await info(job)) as JobInfo<D>;
    },
    process(name, handler) {
      handlers.set(name, handler as JobHandler);
      worker ??= new Worker(options.name, run, {
        connection, concurrency: options.concurrency,
      });
    },
    async get(id) {
      const job = await queue.getJob(bullId(id));
      return job === undefined ? undefined : info(job);
    },
    async failed() {
      return Promise.all((await queue.getFailed()).map(info));
    },
    async drain() {
      for (;;) {
        const counts = await queue.getJobCounts("waiting", "active", "delayed");
        if (Object.values(counts).every((n) => n === 0)) return;
        await sleep(5);
      }
    },
    async close() {
      await worker?.close(); // lets the running jobs end; waiting jobs stay in Redis
      await queue.close();
    },
  };
}
