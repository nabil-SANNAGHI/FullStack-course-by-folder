// file: examples/4.2/mini-pool.mts (a small worker pool: ids, Pending, dispatch)
import { Worker } from "node:worker_threads";

type Pending = { resolve: (value: unknown) => void; reject: (e: Error) => void };
type Job = { id: number; data: unknown; pending: Pending };
type Slot = { worker: Worker; current: Job | null; dead: boolean };

export function createMiniPool(url: URL, size: number, maxRestarts = 3) {
  const slots: Slot[] = [];
  const queue: Job[] = [];
  let nextId = 1;
  let restarts = 0;
  let completed = 0;
  let closed = false;

  function dispatch(): void {
    for (const slot of slots) {
      const job = queue[0];
      if (job === undefined) return;
      if (slot.current !== null || slot.dead) continue;
      queue.shift();
      slot.current = job;
      slot.worker.postMessage({ id: job.id, data: job.data });
    }
  }

  function spawn(): void {
    const slot: Slot = { worker: new Worker(url), current: null, dead: false };
    slots.push(slot);
    slot.worker.on("message", (msg: { id: number; result: unknown }) => {
      const job = slot.current;
      if (job === null || job.id !== msg.id) return;
      slot.current = null;
      completed += 1;
      job.pending.resolve(msg.result);
      dispatch();
    });
    slot.worker.on("error", (cause: Error) => {
      slot.dead = true;
      slot.current?.pending.reject(new Error("worker failed", { cause }));
      slot.current = null;
    });
    slot.worker.on("exit", () => {
      slots.splice(slots.indexOf(slot), 1);
      slot.current?.pending.reject(new Error("worker exited")); // settles once
      if (!closed && restarts < maxRestarts) {
        restarts += 1;
        spawn();
      } else if (!closed && slots.length === 0) {
        const reason = new Error("pool has no workers");
        for (const job of queue.splice(0)) job.pending.reject(reason);
      }
      dispatch();
    });
  }

  for (let i = 0; i < size; i += 1) spawn();

  return {
    run(data: unknown): Promise<unknown> {
      if (closed) return Promise.reject(new Error("pool is closed"));
      if (slots.length === 0) return Promise.reject(new Error("pool has no workers"));
      return new Promise((resolve, reject) => {
        queue.push({ id: nextId++, data, pending: { resolve, reject } });
        dispatch();
      });
    },
    stats() {
      const busy = slots.filter((s) => s.current !== null).length;
      return { size: slots.length, busy, queued: queue.length, completed, restarts };
    },
    async close(): Promise<void> {
      closed = true;
      for (const job of queue.splice(0)) job.pending.reject(new Error("pool is closed"));
      await Promise.all(slots.map((s) => s.worker.terminate()));
    },
  };
}
