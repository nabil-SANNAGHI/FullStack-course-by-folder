// file: examples/1.7/solutions/ex-retry-bugs.mts
// Solution to "Challenge: retry bugs" (Section 1.7.10). This module prints nothing;
// ex-retry-bugs-demo.mts runs it.

export class TransientError extends Error {
  name = "TransientError"; // a failure that may pass: trying again can help
}

export class ValidationError extends Error {
  name = "ValidationError"; // a permanent failure: the same input fails again
}

export interface RetryOptions {
  readonly attempts: number; // the most tries, the first one included
  readonly baseMs: number; // the first wait
  readonly maxMs: number; // the longest single wait
  readonly signal: AbortSignal;
  readonly random: () => number; // Math.random in production; a fixed value in tests
}

// The abortable wait of Section 1.7.5 (copied from examples/1.7/abortable.mts).
function sleep(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(signal.reason);
      return;
    }
    const onAbort = (): void => {
      clearTimeout(timer);
      reject(signal.reason);
    };
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    signal.addEventListener("abort", onAbort, { once: true });
  });
}

// The wait before retry number n (1, 2, 3, ...), capped, with jitter.
export function retryDelay(retry: number, options: RetryOptions): number {
  const delayMs = Math.min(options.baseMs * 2 ** (retry - 1), options.maxMs); // fix 1
  return Math.round(delayMs * (0.5 + options.random() / 2));
}

export async function retry(
  operation: () => Promise<string>,
  options: RetryOptions,
): Promise<string> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= options.attempts; attempt += 1) {
    options.signal.throwIfAborted(); // fix 3: no new try after an abort
    try {
      return await operation(); // fix 4: a rejection now lands in this catch
    } catch (error: unknown) {
      // fixes 2 and 3: only a transient error, and only while not aborted
      if (!(error instanceof TransientError) || options.signal.aborted) throw error;
      lastError = error;
      if (attempt < options.attempts) {
        await sleep(retryDelay(attempt, options), options.signal); // fix 3
      }
    }
  }
  throw lastError;
}
