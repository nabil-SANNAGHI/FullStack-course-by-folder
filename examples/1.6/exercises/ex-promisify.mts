// Starter for the exercise "Guided: promisify a callback API" (Section 1.6.10). Copy
// this file to examples/1.6/solutions/ex-promisify.mts and extend it there.

// An "error-first" callback: the first argument is an Error, or null on success;
// the result comes second (the convention of Node.js's older APIs).
type RateCallback = (error: Error | null, rate?: number) => void;

const rates = new Map<string, number>([
  ["EUR", 0.92],
  ["GBP", 0.79],
]);

// The legacy API: it answers about 10 ms later through the callback.
function loadRate(currency: string, callback: RateCallback): void {
  setTimeout(() => {
    const rate = rates.get(currency);
    if (rate === undefined) callback(new Error(`no rate for ${currency}`));
    else callback(null, rate);
  }, 10);
}

// Today's code: each step nests inside the previous step's callback, and each level
// must check its own error.
loadRate("EUR", (error, eur) => {
  if (error !== null) {
    console.log("failed:", String(error));
    return;
  }
  console.log("EUR", eur);
  loadRate("JPY", (error2, jpy) => {
    if (error2 !== null) {
      console.log("failed:", String(error2));
      return;
    }
    console.log("JPY", jpy);
  });
});
