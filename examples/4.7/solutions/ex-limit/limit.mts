// file: examples/4.7/solutions/ex-limit/limit.mts
// Exercise 5 (Sections 4.7.7 and 4.7.8): the place is handed to the next call in
// `finally`, and a queued call removes itself when its signal aborts.
export interface Limiter {
  run<T>(task: () => Promise<T>, signal?: AbortSignal): Promise<T>;
}

export function createLimiter(limit: number): Limiter {
  let active = 0;
  const queue: Array<() => void> = [];
  const release = (): void => {
    const start = queue.shift();
    if (start) start(); // the place passes on: `active` stays the same
    else active--;
  };
  return {
    async run(task, signal) {
      signal?.throwIfAborted();
      if (active < limit) {
        active++;
      } else {
        await new Promise<void>((resolve, reject) => {
          const start = (): void => {
            signal?.removeEventListener("abort", onAbort);
            resolve();
          };
          const onAbort = (): void => {
            queue.splice(queue.indexOf(start), 1);
            reject(signal?.reason);
          };
          queue.push(start);
          signal?.addEventListener("abort", onAbort, { once: true });
        });
      }
      try {
        return await task();
      } finally {
        release();
      }
    },
  };
}
