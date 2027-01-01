// file: examples/5.9/exercises/ex-retry/retrying.mts
// Exercise: retry only a retryable error (Section 5.9.4). Edit `callWithRetry` until
// `node examples/5.9/exercises/ex-retry/check-retry.mts` passes.
export interface RetryOptions {
  readonly attempts: number; // the most tries, the first included
  readonly baseDelayMs: number; // the wait before the second try; it doubles
  readonly wait: (ms: number) => Promise<void>; // a timer in a service, a recorder here
}

export async function callWithRetry<T>(
  send: (attempt: number) => Promise<T>,
  options: RetryOptions,
): Promise<T> {
  // TODO: `attempts` must be an integer of at least 1, else throw a RangeError before
  // any call. Call `send(attempt)` with 1, 2, 3 ... . An error whose `retryable` is
  // exactly true is retried after `wait(baseDelayMs * 2 ** (attempt - 1))`, but never
  // after the last attempt (no wait then: throw that error). Any other error, of any
  // type (a string, null), is thrown at once, as it is.
  void options;
  return send(1);
}
