// file: examples/4.2/solutions/ex-timeout/timeout-pool.mts
// A small generic worker pool: one job per worker at a time, the rest wait in a queue.
import { Worker } from "node:worker_threads";

type Job = {
  data: unknown;
  timeoutMs: number | undefined;
  resolve: (value: unknown) => void;
  reject: (reason: Error) => void;
};
type Slot = {
  worker: Worker;
  current: Job | null;
  dead: boolean;
  timer: NodeJS.Timeout | undefined;
};

export function createPool(url: URL, size: number) {
  const slots: Slot[] = [];
  const queue: Job[] = [];
  let closed = false;

  function dispatch(): void {
    for (const slot of slots) {
      const job = queue[0];
      if (job === undefined) return;
      if (slot.current !== null || slot.dead) continue;
      queue.shift();
      slot.current = job;
      if (job.timeoutMs !== undefined) {
        const limit = job.timeoutMs;
        slot.timer = setTimeout(() => {
          slot.current = null; // settle once: the exit handler finds no job
          slot.dead = true; // dispatch skips it while it terminates
          job.reject(new Error(`job timed out after ${limit} ms`));
          void slot.worker.terminate();
          spawn(); // the replacement
          dispatch();
        }, limit);
      }
      slot.worker.postMessage(job.data);
    }
  }

  function spawn(): void {
    const slot: Slot = {
      worker: new Worker(url),
      current: null,
      dead: false,
      timer: undefined,
    };
    slots.push(slot);
    slot.worker.on("message", (result: unknown) => {
      clearTimeout(slot.timer);
      const job = slot.current;
      slot.current = null;
      job?.resolve(result);
      dispatch();
    });
    slot.worker.on("error", (cause: Error) => {
      slot.dead = true;
      slot.current?.reject(new Error("worker failed", { cause }));
      slot.current = null;
    });
    slot.worker.on("exit", () => {
      clearTimeout(slot.timer);
      slots.splice(slots.indexOf(slot), 1);
      slot.current?.reject(new Error("worker exited"));
      dispatch();
    });
  }

  for (let i = 0; i < size; i += 1) spawn();

  return {
    run(data: unknown, timeoutMs?: number): Promise<unknown> {
      if (closed) return Promise.reject(new Error("pool is closed"));
      return new Promise((resolve, reject) => {
        queue.push({ data, timeoutMs, resolve, reject });
        dispatch();
      });
    },
    async close(): Promise<void> {
      closed = true;
      for (const job of queue.splice(0)) job.reject(new Error("pool is closed"));
      await Promise.all(slots.map((slot) => slot.worker.terminate()));
    },
  };
}
