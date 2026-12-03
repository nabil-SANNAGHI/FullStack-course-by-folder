// file: examples/1.7/retry-page-demo.mts
import { AppError } from "./app-error.mts";
import { retryPage } from "./retry-page.mts";
import type { Page } from "./retry-page.mts";

// A fake supplier that answers 503 (service unavailable) for its first two calls.
async function loadPage3(attempt: number): Promise<Page> {
  if (attempt <= 2) throw new AppError("503 from supplier", "SUPPLIER_DOWN", true);
  console.log(`attempt ${attempt} ok`);
  return { number: 3, refs: ["A-1001", "A-1002"] };
}

async function main(): Promise<void> {
  const page = await retryPage(loadPage3, {
    attempts: 4,
    baseMs: 20,
    maxMs: 1000,
    signal: new AbortController().signal, // nobody aborts this run
    random: () => 1, // factor 1: no jitter, so the waits are 20 and 40 ms
    onRetry: (attempt, error, delayMs) =>
      console.log(`attempt ${attempt} failed: ${String(error)}; wait ${delayMs} ms`),
  });
  console.log(`page ${page.number}: ${page.refs.join(", ")}`);
}

main();
