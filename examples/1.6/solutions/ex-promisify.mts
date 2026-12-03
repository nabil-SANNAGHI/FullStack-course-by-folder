// file: examples/1.6/solutions/ex-promisify.mts
// Solution to "Guided: promisify a callback API" (Section 1.6.10), from the starter
// examples/1.6/exercises/ex-promisify.mts.

// An "error-first" callback: the first argument is an Error, or null on success;
// the result comes second (the convention of Node.js's older APIs).
export type RateCallback = (error: Error | null, rate?: number) => void;

const rates = new Map<string, number>([
  ["EUR", 0.92],
  ["GBP", 0.79],
]);

// The legacy API, unchanged: it answers about 10 ms later through the callback.
export function loadRate(currency: string, callback: RateCallback): void {
  setTimeout(() => {
    const rate = rates.get(currency);
    if (rate === undefined) callback(new Error(`no rate for ${currency}`));
    else callback(null, rate);
  }, 10);
}

// The promise version: the executor starts the legacy call, and its callback
// settles the promise exactly once (Section 1.6.3).
export function loadRateAsync(currency: string): Promise<number> {
  return new Promise<number>((resolve, reject) => {
    loadRate(currency, (error, rate) => {
      if (error !== null) reject(error);
      else if (rate === undefined) reject(new Error(`empty answer for ${currency}`));
      else resolve(rate); // rate? is optional in the type, so check it is there
    });
  });
}
