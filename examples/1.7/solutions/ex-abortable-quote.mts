// file: examples/1.7/solutions/ex-abortable-quote.mts
// Solution to "Guided: a cancellable quote" (Section 1.7.10). This module prints
// nothing; ex-abortable-quote-demo.mts runs it.

const prices = new Map([["MUG-1", 1250]]); // price in cents

// A fake supplier call that answers after 50 ms, or stops as soon as signal aborts.
// Same shape as the abortable sleep of Section 1.7.5.
export function fetchQuote(sku: string, signal: AbortSignal): Promise<number> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(signal.reason); // aborted before we started: fail at once
      return;
    }
    const onAbort = (): void => {
      clearTimeout(timer); // the supplier's work stops here
      reject(signal.reason);
    };
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", onAbort); // no listener left behind
      resolve(prices.get(sku) ?? 0);
    }, 50);
    signal.addEventListener("abort", onAbort, { once: true });
  });
}

// Aborts the quote after ms, or earlier if the caller's signal aborts first.
export async function quoteWithin(
  sku: string,
  ms: number,
  signal?: AbortSignal,
): Promise<number> {
  const timeout = new AbortController(); // not AbortSignal.timeout: mockable in tests
  const timer = setTimeout(() => {
    timeout.abort(new Error(`quote for ${sku} timed out after ${ms} ms`));
  }, ms);
  const signals = signal === undefined ? [timeout.signal] : [signal, timeout.signal];
  try {
    return await fetchQuote(sku, AbortSignal.any(signals)); // the first abort wins
  } finally {
    clearTimeout(timer); // the quote settled: the timeout is no longer needed
  }
}
