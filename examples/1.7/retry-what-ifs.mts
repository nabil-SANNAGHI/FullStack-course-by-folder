// file: examples/1.7/retry-what-ifs.mts
import { ValidationError } from "./app-error.mts";
import { backoffDelay, retryPage } from "./retry-page.mts";
import type { Page } from "./retry-page.mts";

let calls = 0;
async function badRequest(): Promise<Page> {
  calls += 1;
  throw new ValidationError("page number must be positive");
}

// Retry everything: a permanent error fails the same way three times.
async function retryEverything(): Promise<Page> {
  for (let attempt = 1; attempt < 3; attempt += 1) {
    try {
      return await badRequest();
    } catch {
      // ignored: try again (no wait, to keep the demo short)
    }
  }
  return badRequest();
}

async function main(): Promise<void> {
  try {
    await retryEverything();
  } catch (error: unknown) {
    console.log(`retry everything: ${calls} calls, ${String(error)}`);
  }
  calls = 0;
  try {
    await retryPage(badRequest, {
      attempts: 3,
      baseMs: 100,
      maxMs: 1000,
      signal: new AbortController().signal,
      random: () => 1,
    });
  } catch (error: unknown) {
    console.log(`classified: ${calls} call, ${String(error)}`);
  }

  // No cap: the 20th retry alone would wait 100 * 2 ** 19 ms.
  const uncapped = backoffDelay(20, 100, Infinity);
  const hours = (uncapped / 3_600_000).toFixed(1);
  console.log(`retry 20, no cap: ${uncapped} ms = ${hours} h`);
  console.log(`retry 20, cap 1000: ${backoffDelay(20, 100, 1000)} ms`);
  // No attempt limit: a supplier that never recovers gets a call every second.
  console.log(`no attempt limit: ${3_600_000 / 1000} calls per hour, forever`);
}

main();
