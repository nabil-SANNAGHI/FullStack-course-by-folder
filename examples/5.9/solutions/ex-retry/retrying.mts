// file: examples/5.9/solutions/ex-retry/retrying.mts
// Solution of examples/5.9/exercises/ex-retry/retrying.mts: a call that is repeated
// only when the error says it may be (Section 5.9.4).
export interface RetryOptions {
  readonly attempts: number; // the most tries, the first included
  readonly baseDelayMs: number; // the wait before the second try; it doubles
  readonly wait: (ms: number) => Promise<void>; // a timer in a service, a recorder here
}

const retryable = (error: unknown): boolean =>
  typeof error === "object" && error !== null
  && (error as { retryable?: unknown }).retryable === true;

export async function callWithRetry<T>(
  send: (attempt: number) => Promise<T>,
  options: RetryOptions,
): Promise<T> {
  const { attempts, baseDelayMs, wait } = options;
  if (!Number.isSafeInteger(attempts) || attempts < 1) {
    throw new RangeError(`attempts must be an integer of at least 1, got ${attempts}`);
  }
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await send(attempt);
    } catch (error: unknown) {
      if (!retryable(error) || attempt === attempts) throw error;
      await wait(baseDelayMs * 2 ** (attempt - 1));
    }
  }
}
