// file: examples/1.6/solutions/ex-with-timeout.mts
// Solution to "Independent: timeout" (Section 1.6.10).

// Settles like work, unless ms pass first: then it rejects. Either way, once work
// settles, the timer is cleared, so it neither fires later nor keeps the process alive.
export function withTimeout(work: Promise<number>, ms: number): Promise<number> {
  const timeout = Promise.withResolvers<number>(); // settled from outside (1.6.5)
  const timer = setTimeout(() => {
    timeout.reject(new Error(`timed out after ${ms} ms`));
  }, ms);
  const settled = work.then(
    (value) => {
      clearTimeout(timer); // the work won: the timer is no longer needed
      return value;
    },
    (reason: unknown) => {
      clearTimeout(timer); // the work failed: same, then pass the failure on
      throw reason;
    },
  );
  return Promise.race([settled, timeout.promise]);
}
