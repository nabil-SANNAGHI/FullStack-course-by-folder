// file: examples/1.7/quiz/which-to-retry.mts
// Backs quiz question 3 (Section 1.7.12): which of three failures a retry can fix.
import { AppError, ValidationError } from "../app-error.mts";
import { retryPage } from "../retry-page.mts";
import type { Page } from "../retry-page.mts";

// Each failure on the first call; the 503 (service unavailable) passes on the second.
const failures: { label: string; makeError: () => Error }[] = [
  {
    label: "503 answer",
    makeError: () => new AppError("503 from supplier", "SUPPLIER_DOWN", true),
  },
  { label: "invalid row", makeError: () => new ValidationError("row 7: quantity is -1") },
  // 401 (not signed in): the API key was refused; the same key fails every time
  { label: "401 answer", makeError: () => new Error("401 from supplier: key refused") },
];

async function main(): Promise<void> {
  for (const { label, makeError } of failures) {
    let calls = 0;
    const load = async (): Promise<Page> => {
      calls += 1;
      if (calls === 1 || label !== "503 answer") throw makeError();
      return { number: 1, refs: ["A-1001"] };
    };
    try {
      const page = await retryPage(load, {
        attempts: 3,
        baseMs: 20,
        maxMs: 100,
        signal: new AbortController().signal,
        random: () => 1, // no jitter: exact waits
      });
      console.log(`${label}: ${calls} calls, got page ${page.number}`);
    } catch (error: unknown) {
      console.log(`${label}: ${calls} call, ${String(error)}`);
    }
  }
}

main();
