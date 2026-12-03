// file: examples/1.7/solutions/ex-abortable-quote-demo.mts
// A 20 ms limit (the quote takes 50 ms), then a 100 ms limit. Real timers.
import { quoteWithin } from "./ex-abortable-quote.mts";

async function main(): Promise<void> {
  for (const limit of [20, 100]) {
    try {
      console.log("price:", await quoteWithin("MUG-1", limit));
    } catch (error: unknown) {
      console.log(String(error));
    }
  }
}

main();
