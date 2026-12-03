// file: acme-orders/src/lib/retry.mts
// Retry with capped exponential backoff and jitter (Section 1.7.6). It retries feed
// pages only until Chapter 1.11 makes it work for any result and drops this import.
import type { FeedPage } from "../orders/supplier-feed.mts";
import { isRetryable } from "./errors.mts";

export interface RetryOptions {
  readonly attempts: number; // the most tries, the first one included
  readonly baseDelayMs: number; // the first wait
  readonly maxDelayMs: number; // the cap: the longest single wait
  readonly signal?: AbortSignal | undefined; // aborting stops waits and new tries
  readonly random?: () => number; // jitter source: Math.random unless a test fixes it
  readonly shouldRetry?: (error: unknown) => boolean; // isRetryable unless given
  readonly onRetry?: (attempt: number, error: unknown, delayMs: number) => void;
}

// The wait before retry number n (1, 2, 3, ...): base * 2 ** (n - 1), at most maxMs.
export function backoffDelay(retryNumber: number, baseMs: number, maxMs: number): number {
  return Math.min(baseMs * 2 ** (retryNumber - 1), maxMs);
}

// Resolves after ms, or rejects with signal.reason once the signal aborts. On both
// paths the timer and the listener are gone afterwards (Section 1.7.5).
export function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(signal.reason);
      return;
    }
    const onAbort = (): void => {
      clearTimeout(timer);
      reject(signal?.reason);
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

export async function retry(
  operation: (attempt: number) => Promise<FeedPage>,
  options: RetryOptions,
): Promise<FeedPage> {
  const { attempts, signal } = options;
  // An async function: this throw rejects the returned promise.
  if (!Number.isSafeInteger(attempts) || attempts < 1) {
    throw new RangeError(`attempts must be an integer of at least 1, got ${attempts}`);
  }
  const random = options.random ?? Math.random;
  const shouldRetry = options.shouldRetry ?? isRetryable;
  const errors: unknown[] = [];
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    signal?.throwIfAborted(); // no new try after an abort
    try {
      return await operation(attempt); // await: catch sees a rejection (1.7.3)
    } catch (error: unknown) {
      // permanent, or aborted meanwhile: pass the error on unchanged
      if (!shouldRetry(error) || signal?.aborted === true) throw error;
      errors.push(error);
      if (attempt < attempts) {
        const capped = backoffDelay(attempt, options.baseDelayMs, options.maxDelayMs);
        const delayMs = Math.round(capped * (0.5 + random() / 2)); // jitter
        options.onRetry?.(attempt, error, delayMs); // a hook for logs and tests
        await sleep(delayMs, signal);
      }
    }
  }
  throw new AggregateError(errors, `failed ${attempts} times`);
}
