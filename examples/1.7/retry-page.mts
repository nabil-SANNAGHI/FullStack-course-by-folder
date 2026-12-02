// file: examples/1.7/retry-page.mts
// Retry with capped exponential backoff and jitter. This module prints nothing.
import { sleep } from "./abortable.mts";
import { AppError } from "./app-error.mts";

export interface Page {
  readonly number: number;
  readonly refs: readonly string[];
}

export interface RetryOptions {
  readonly attempts: number; // attempt limit: the most tries, the first one included
  readonly baseMs: number; // the first wait
  readonly maxMs: number; // backoff cap: the longest single wait
  readonly signal: AbortSignal;
  readonly random: () => number; // Math.random in production; a fixed value in tests
  readonly onRetry?: (attempt: number, error: unknown, delayMs: number) => void;
}

// Wait before retry number n (1, 2, 3, ...): base * 2 ** (n - 1), never above maxMs.
export function backoffDelay(retry: number, baseMs: number, maxMs: number): number {
  return Math.min(baseMs * 2 ** (retry - 1), maxMs);
}

// Jitter: multiply by a random factor from 0.5 to 1 (random() is from 0 up to 1).
export function jittered(delayMs: number, random: () => number): number {
  return Math.round(delayMs * (0.5 + random() / 2));
}

// Only errors that say so are retried: our AppError with retryable = true.
export function isRetryable(error: unknown): boolean {
  return error instanceof AppError && error.retryable;
}

export async function retryPage(
  load: (attempt: number) => Promise<Page>,
  options: RetryOptions,
): Promise<Page> {
  const errors: unknown[] = [];
  for (let attempt = 1; attempt <= options.attempts; attempt += 1) {
    options.signal.throwIfAborted(); // no new attempt after an abort
    try {
      return await load(attempt); // await: catch sees a rejection (Section 1.7.3)
    } catch (error: unknown) {
      // permanent, or aborted during the attempt: pass the error on unchanged
      if (!isRetryable(error) || options.signal.aborted) throw error;
      errors.push(error);
      if (attempt < options.attempts) {
        const delayMs = jittered(
          backoffDelay(attempt, options.baseMs, options.maxMs),
          options.random,
        );
        options.onRetry?.(attempt, error, delayMs); // a hook for logs and tests
        await sleep(delayMs, options.signal); // the wait is abortable too
      }
    }
  }
  throw new AggregateError(errors, `failed ${options.attempts} times`);
}
