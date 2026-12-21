// file: acme-orders/server/src/workers/price-pool.mts
// A fixed set of pricing workers plus a queue (Section 4.2.9, with the real worker).
// Section 4.3.10 adds runFrame and a guard around postMessage.
import { availableParallelism } from "node:os";
import { Worker } from "node:worker_threads";
import type { ResourceLimits } from "node:worker_threads";
import type { PricingPolicy } from "acme-orders";
import type { FrameRequest, PriceReply, PriceRequest } from "./price-worker.mts";

export interface PricePoolOptions {
  readonly policy: PricingPolicy;
  readonly size?: number;
  readonly resourceLimits?: ResourceLimits;
  readonly workerUrl?: URL; // a seam: a test can substitute a misbehaving worker
  readonly maxRestarts?: number;
}

export interface PoolStats {
  size: number;
  busy: number;
  queued: number;
  completed: number;
  restarts: number;
}

export interface PricePool {
  run(orders: PriceRequest["orders"]): Promise<Float64Array>;
  // The pool takes the frame: it is detached when the job is sent, so do not touch it
  // after the call (Section 4.2.6). It must be an ArrayBuffer of exactly the data.
  runFrame(frame: ArrayBuffer): Promise<Float64Array>;
  stats(): PoolStats;
  close(): Promise<void>;
}

interface Job {
  readonly request: PriceRequest | FrameRequest;
  readonly resolve: (totals: Float64Array) => void;
  readonly reject: (reason: Error) => void;
}

interface Slot {
  readonly worker: Worker;
  current: Job | null;
  dead: boolean;
}

export function createPricePool(options: PricePoolOptions): PricePool {
  const {
    policy,
    size = availableParallelism(), // Chapter 4.5 owns node:os
    resourceLimits,
    workerUrl = new URL("./price-worker.mts", import.meta.url),
    maxRestarts = 3,
  } = options;
  if (!Number.isInteger(size) || size < 1) throw new RangeError("size must be >= 1");

  const slots: Slot[] = [];
  const queue: Job[] = [];
  let nextId = 1;
  let completed = 0;
  let restarts = 0;
  let closed = false;

  function dispatch(): void {
    for (const slot of slots) {
      while (slot.current === null && !slot.dead) {
        const job = queue.shift();
        if (job === undefined) return;
        slot.current = job;
        const transfer = "frame" in job.request ? [job.request.frame] : [];
        try {
          slot.worker.postMessage(job.request, transfer);
        } catch (cause) {
          // A DataCloneError (a pooled Buffer's slab, Section 4.3.8) is thrown here, and
          // dispatch also runs inside message handlers: free the slot, fail this job.
          slot.current = null;
          job.reject(new Error("job could not be sent", { cause }));
        }
      }
    }
  }

  function spawn(): void {
    const worker = new Worker(workerUrl, { workerData: policy, resourceLimits });
    const slot: Slot = { worker, current: null, dead: false };
    slots.push(slot);
    worker.on("message", (reply: PriceReply) => {
      const job = slot.current;
      if (job === null || job.request.id !== reply.id) return;
      slot.current = null;
      completed += 1;
      if ("error" in reply) {
        const failure = new Error(reply.error.message);
        failure.name = reply.error.name;
        job.reject(failure);
      } else {
        job.resolve(reply.totals);
      }
      dispatch();
    });
    worker.on("error", (cause: Error) => {
      slot.dead = true; // "error" comes before "exit"
      slot.current?.reject(new Error("pricing worker failed", { cause }));
      slot.current = null;
    });
    worker.on("exit", () => {
      slots.splice(slots.indexOf(slot), 1);
      slot.current?.reject(new Error("pricing worker exited")); // settles once
      slot.current = null;
      if (!closed && restarts < maxRestarts) {
        restarts += 1;
        spawn();
      } else if (!closed && slots.length === 0) {
        const reason = new Error("pool has no workers");
        for (const job of queue.splice(0)) job.reject(reason);
      }
      dispatch();
    });
  }

  for (let i = 0; i < size; i += 1) spawn();

  type Make = (id: number) => PriceRequest | FrameRequest;
  function submit(make: Make): Promise<Float64Array> {
    if (closed) return Promise.reject(new Error("pool is closed"));
    if (slots.length === 0) return Promise.reject(new Error("pool has no workers"));
    return new Promise<Float64Array>((resolve, reject) => {
      queue.push({ request: make(nextId++), resolve, reject });
      dispatch();
    });
  }

  return {
    run(orders) {
      return submit((id) => ({ id, orders }));
    },
    runFrame(frame) {
      if (frame.detached) return Promise.reject(new TypeError("frame is detached"));
      return submit((id) => ({ id, frame }));
    },
    stats() {
      const busy = slots.filter((slot) => slot.current !== null).length;
      return { size: slots.length, busy, queued: queue.length, completed, restarts };
    },
    async close() {
      closed = true;
      for (const job of queue.splice(0)) job.reject(new Error("pool is closed"));
      await Promise.all(slots.map((slot) => slot.worker.terminate()));
    },
  };
}
