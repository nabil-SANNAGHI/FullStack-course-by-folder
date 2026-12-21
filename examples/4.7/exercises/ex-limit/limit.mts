// file: examples/4.7/exercises/ex-limit/limit.mts
// Exercise 5 (Sections 4.7.7 and 4.7.8): a concurrency limiter, a semaphore. `run`
// starts the task at once while fewer than `limit` tasks run, and queues it
// otherwise. A finished task, resolved or rejected, hands its place to the next in
// line. A call that is still queued when its `signal` aborts leaves the queue, never
// starts, and rejects with the signal's reason. Today a failed task keeps its
// place for good, and the signal is ignored. Fix it.
export interface Limiter {
  run<T>(task: () => Promise<T>, signal?: AbortSignal): Promise<T>;
}

export function createLimiter(limit: number): Limiter {
  let active = 0;
  const queue: Array<() => void> = [];
  const next = (): void => {
    const start = queue.shift();
    if (start) start();
    else active--;
  };
  return {
    async run(task) {
      if (active < limit) active++;
      else await new Promise<void>((resolve) => queue.push(resolve));
      const result = await task();
      next();
      return result;
    },
  };
}
