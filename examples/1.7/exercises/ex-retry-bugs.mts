// file: examples/1.7/exercises/ex-retry-bugs.mts
// Starter for the exercise "Challenge: retry bugs" (Section 1.7.10). Copy this
// file to examples/1.7/solutions/ex-retry-bugs.mts and fix it there.

class TransientError extends Error {
  name = "TransientError"; // a failure that may pass: trying again can help
}

interface RetryOptions {
  readonly attempts: number; // the most tries, the first one included
  readonly baseMs: number; // the first wait
  readonly maxMs: number; // the longest single wait
  readonly signal: AbortSignal;
  readonly random: () => number; // Math.random in production; a fixed value in tests
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// The wait before retry number n (1, 2, 3, ...), with jitter.
function retryDelay(retry: number, options: RetryOptions): number {
  const delayMs = options.baseMs * 2 ** (retry - 1);
  return Math.round(delayMs * (0.5 + options.random() / 2));
}

async function retry(
  operation: () => Promise<string>,
  options: RetryOptions,
): Promise<string> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= options.attempts; attempt += 1) {
    try {
      return operation();
    } catch (error: unknown) {
      lastError = error;
      await sleep(retryDelay(attempt, options));
    }
  }
  throw lastError;
}

async function main(): Promise<void> {
  const options: RetryOptions = {
    attempts: 5,
    baseMs: 100,
    maxMs: 1000,
    signal: new AbortController().signal,
    random: () => 1, // factor 1: no jitter, so the delays are exact
  };
  const delays = [1, 2, 3, 4, 5].map((n) => retryDelay(n, options));
  console.log("delays:", delays.join(" "), `(maxMs ${options.maxMs})`);

  let calls = 0;
  const flaky = async (): Promise<string> => { // fails twice, then answers
    calls += 1;
    if (calls < 3) throw new TransientError(`supplier busy (call ${calls})`);
    return "page 1";
  };
  try {
    console.log("result:", await retry(flaky, options));
  } catch (error: unknown) {
    console.log("failed:", String(error));
  }
  console.log("calls:", calls);
}

main();
