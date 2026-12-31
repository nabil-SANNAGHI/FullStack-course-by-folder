// file: examples/5.8/broken/queue-two-counters.mts
// BROKEN: drain() reads two counters (the first draft). Else queue-cut.mts (5.8.3);
// what follows is that file's header, unchanged: a cut copy of what
// Lab A (Section 5.8.11) puts in acme-orders: `concurrency` long-lived worker loops take
// jobs from a list, and every try goes through the core's retry with capped exponential
// backoff and jitter (Section 1.7.6). The loops start when the queue is built, so a job
// runs in no request's context (Section 5.8.4). Jobs live in this process only.
import { AppError } from "../../../acme-orders/src/index.mts";
import { retry } from "../../../acme-orders/src/lib/retry.mts";
import type {
  AddOptions, Job, JobHandler, JobInfo, JobQueue, JobState,
} from "../job-queue.mts";

export interface MemoryQueueOptions {
  readonly concurrency: number; // worker loops: the most jobs running at once
  readonly attempts: number; // tries per job, the first included
  readonly baseDelayMs: number;
  readonly maxDelayMs: number;
  readonly random?: () => number; // jitter source; a test fixes it
}

interface Entry extends Job {
  state: JobState;
  attempts: number;
  result?: unknown;
  failedReason?: string;
}

const info = (record: Entry): JobInfo => ({ ...record });

export function createMemoryQueue(options: MemoryQueueOptions): JobQueue {
  const records = new Map<string, Entry>();
  const waiting: Entry[] = [];
  const handlers = new Map<string, JobHandler>();
  const wakers: (() => void)[] = [];
  const idle: (() => void)[] = [];
  const stop = new AbortController(); // close() aborts the waits between tries
  let running = 0;
  let pending = 0; // added and not finished: waiting, or taken by a loop, or running
  let closed = false;
  let sequence = 0;

  const notifyIdle = (): void => {
    if (waiting.length > 0 || running > 0) return;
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
    running += 1;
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
      running -= 1;
      notifyIdle();
    }
  }

  const loops = Array.from({ length: options.concurrency }, async () => {
    for (let job = await take(); job !== undefined; job = await take()) await run(job);
  });

  return {
    async add(name, data, addOptions: AddOptions = {}) {
      if (closed) throw new Error("the queue is closed");
      const id = addOptions.jobId ?? `job-${(sequence += 1)}`;
      const existing = records.get(id);
      if (existing !== undefined) return info(existing) as JobInfo<typeof data>;
      const record: Entry = { id, name, data, state: "waiting", attempts: 0 };
      records.set(id, record);
      pending += 1;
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
      if (waiting.length === 0 && running === 0) return;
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
