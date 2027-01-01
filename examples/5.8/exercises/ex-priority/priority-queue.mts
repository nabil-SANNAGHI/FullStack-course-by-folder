// file: examples/5.8/exercises/ex-priority/priority-queue.mts
// Exercise: a `priority` option (Section 5.8.3's queue as a copy). Edit `add` (step 1);
// the rest is the same as the queue of Lab A (Section 5.8.11).
import { AppError } from "../../../../acme-orders/src/index.mts";
import { retry } from "../../../../acme-orders/src/lib/retry.mts";
import type {
  AddOptions, Job, JobHandler, JobInfo, JobQueue, JobState,
} from "../../../../acme-orders/api-nest/src/jobs/job-queue.mts";


export interface MemoryQueueOptions {
  readonly concurrency: number; // worker loops: the most jobs running at once
  readonly attempts: number; // tries per job, the first included
  readonly baseDelayMs: number;
  readonly maxDelayMs: number;
  readonly random?: () => number; // jitter source; a test fixes it
}

// `priority`: an integer; a smaller number is taken first, and none means 0.
export interface PriorityAddOptions extends AddOptions {
  readonly priority?: number;
}

export interface PriorityQueue extends JobQueue {
  add<D>(name: string, data: D, options?: PriorityAddOptions): Promise<JobInfo<D>>;
}

interface Entry extends Job {
  state: JobState;
  attempts: number;
  priority: number;
  result?: unknown;
  failedReason?: string;
}

const info = (record: Entry): JobInfo => ({ ...record });

export function createPriorityQueue(options: MemoryQueueOptions): PriorityQueue {
  const records = new Map<string, Entry>();
  const waiting: Entry[] = [];
  const handlers = new Map<string, JobHandler>();
  const wakers: (() => void)[] = [];
  const idle: (() => void)[] = [];
  const stop = new AbortController(); // close() aborts the waits between tries
  let pending = 0; // added and not finished: waiting, or taken by a loop, or running
  let closed = false;
  let sequence = 0;

  const notifyIdle = (): void => {
    if (pending > 0) return;
    for (const resolve of idle.splice(0)) resolve();
  };

  async function take(): Promise<Entry | undefined> {
    for (;;) {
      if (closed) return undefined; // jobs still waiting are left: memory keeps no more
      const next = waiting.shift();
      if (next !== undefined) return next;
      await new Promise<void>((resolve) => wakers.push(resolve));
    }
  }

  async function run(record: Entry): Promise<void> {
    record.state = "active";
    try {
      const handler = handlers.get(record.name);
      if (handler === undefined) {
        throw new AppError("INVALID_INPUT", `no handler for job ${record.name}`);
      }
      record.result = await retry(async (attempt) => {
        record.attempts = attempt;
        return handler(record);
      }, {
        attempts: options.attempts,
        baseDelayMs: options.baseDelayMs,
        maxDelayMs: options.maxDelayMs,
        signal: stop.signal,
        ...(options.random === undefined ? {} : { random: options.random }),
      });
      record.state = "completed";
    } catch (error: unknown) {
      const last = error instanceof AggregateError ? error.errors.at(-1) : error;
      record.failedReason = last instanceof Error ? last.message : String(last);
      record.state = "failed";
    } finally {
      pending -= 1;
      notifyIdle();
    }
  }

  const loops = Array.from({ length: options.concurrency }, async () => {
    for (let job = await take(); job !== undefined; job = await take()) await run(job);
  });

  return {
    async add(name, data, addOptions: PriorityAddOptions = {}) {
      if (closed) throw new Error("the queue is closed");
      const id = addOptions.jobId ?? `job-${(sequence += 1)}`;
      const existing = records.get(id);
      if (existing !== undefined) return info(existing) as JobInfo<typeof data>;
      const priority = addOptions.priority ?? 0;
      const record: Entry = {
        id, name, data, state: "waiting", attempts: 0, priority,
      };
      records.set(id, record);
      pending += 1;
      // 1. TODO: keep `waiting` ordered by `priority`, smaller first, and jobs with the
      //    same priority in the order they were added. A job that is running is not
      //    taken back. Today every job goes to the end.
      waiting.push(record);
      wakers.shift()?.();
      return info(record) as JobInfo<typeof data>;
    },
    process(name, handler) {
      handlers.set(name, handler as JobHandler);
    },
    async get(id) {
      const record = records.get(id);
      return record === undefined ? undefined : info(record);
    },
    async failed() {
      return [...records.values()].filter((r) => r.state === "failed").map(info);
    },
    async drain() {
      // after close() the jobs still waiting will never run: wait for the running ones
      if (closed) return void (await Promise.all(loops));
      if (pending === 0) return;
      await new Promise<void>((resolve) => idle.push(resolve));
    },
    async close() {
      closed = true;
      stop.abort(new Error("the queue is closing"));
      for (const wake of wakers.splice(0)) wake();
      await Promise.all(loops);
      for (const resolve of idle.splice(0)) resolve(); // waiting jobs will not run
    },
  };
}
