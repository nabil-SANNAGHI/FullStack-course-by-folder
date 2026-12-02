// file: examples/1.6/solutions/ex-promisify-demo.mts
// The starter's two lookups, now flat: one try/catch handles either failure
import { loadRateAsync } from "./ex-promisify.mts";

async function main(): Promise<void> {
  try {
    console.log("EUR", await loadRateAsync("EUR"));
    console.log("JPY", await loadRateAsync("JPY"));
  } catch (error: unknown) {
    console.log("failed:", String(error));
  }
}

main();
