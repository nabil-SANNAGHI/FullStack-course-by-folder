// file: examples/4.6/solutions/ex-queue/queue.mts
// Exercise 4 (Sections 4.6.8 and 4.6.9): capture the submitter's context with
// AsyncLocalStorage.snapshot() at submit time and start the job through it.
import { AsyncLocalStorage } from "node:async_hooks";

export interface ContextQueue {
  submit<T>(job: () => Promise<T>): Promise<T>;
}

export function contextQueue(limit: number): ContextQueue {
  const waiting: Array<() => Promise<void>> = [];
  let active = 0;
  const pump = (): void => {
    while (active < limit && waiting.length > 0) {
      const start = waiting.shift();
      if (start === undefined) return;
      active++;
      void start().finally(() => {
        active--;
        pump();
      });
    }
  };
  return {
    submit<T>(job: () => Promise<T>): Promise<T> {
      const snapshot = AsyncLocalStorage.snapshot();
      return new Promise<T>((resolve, reject) => {
        waiting.push(() => snapshot(job).then(resolve, reject));
        pump();
      });
    },
  };
}
