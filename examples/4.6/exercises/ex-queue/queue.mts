// file: examples/4.6/exercises/ex-queue/queue.mts
// Exercise 4 (Sections 4.6.8 and 4.6.9): a queue that runs at most `limit` jobs at a
// time. A job must see the request context of whoever submitted it, not of whoever
// happened to start it. Today a job that waits for a free slot starts inside the
// previous job's continuation and reads that job's context.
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
      return new Promise<T>((resolve, reject) => {
        waiting.push(() => job().then(resolve, reject));
        pump();
      });
    },
  };
}
