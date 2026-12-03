// file: examples/1.7/solutions/ex-retry-bugs-demo.mts
// The starter's run, fixed. The delays line uses baseMs 100; the real retry uses
// baseMs 20, so its two waits are 20 and 40 ms.
import { retry, retryDelay, TransientError } from "./ex-retry-bugs.mts";
import type { RetryOptions } from "./ex-retry-bugs.mts";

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
    console.log("result:", await retry(flaky, { ...options, baseMs: 20 }));
  } catch (error: unknown) {
    console.log("failed:", String(error));
  }
  console.log("calls:", calls);
}

main();
