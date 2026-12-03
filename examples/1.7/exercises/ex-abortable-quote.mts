// file: examples/1.7/exercises/ex-abortable-quote.mts
// Starter for the exercise "Guided: a cancellable quote" (Section 1.7.10). Copy
// this file to examples/1.7/solutions/ex-abortable-quote.mts and extend it there.

const prices = new Map([["MUG-1", 1250]]); // price in cents

// A fake supplier call: answers after 50 ms and cannot be stopped.
function fetchQuote(sku: string): Promise<number> {
  return new Promise((resolve) => {
    setTimeout(() => {
      console.log(`quote finished anyway: ${sku}`);
      resolve(prices.get(sku) ?? 0);
    }, 50);
  });
}

// The timeout of Section 1.6.5: the race settles, but the quote keeps running.
function quoteWithin(sku: string, ms: number): Promise<number> {
  const timedOut = new Promise<number>((_resolve, reject) => { // _: unused parameter
    setTimeout(() => reject(new Error(`quote for ${sku} timed out after ${ms} ms`)), ms);
  });
  return Promise.race([fetchQuote(sku), timedOut]);
}

async function main(): Promise<void> {
  try {
    console.log("price:", await quoteWithin("MUG-1", 20));
  } catch (error: unknown) {
    console.log(String(error));
  }
}

main();
