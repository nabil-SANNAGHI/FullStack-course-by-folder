// file: examples/1.6/limited-lookups.mts
import { mapLimited } from "./map-limited.mts";

// Ten SKUs and how long the fake stock service takes for each (20 ms steps).
const latencyMs = [40, 80, 20, 120, 20, 40, 40, 60, 80, 40];
const skus = latencyMs.map((_, i) => `P${i + 1}`);

let inFlight = 0; // lookups started and not yet settled
let peak = 0; // the largest inFlight seen
const finished: string[] = []; // completion order

async function lookupStock(sku: string): Promise<string> {
  inFlight += 1;
  peak = Math.max(peak, inFlight);
  const ms = latencyMs[skus.indexOf(sku)] ?? 0;
  await new Promise<void>((resolve) => setTimeout(resolve, ms)); // network latency
  inFlight -= 1;
  finished.push(sku);
  return `${sku}:${ms / 10}`; // the service answers a stock count
}

async function main(): Promise<void> {
  const results = await mapLimited(skus, 3, lookupStock);
  console.log("finished:", finished.join(" "));
  console.log("results: ", results.join(" "));
  console.log("peak in flight:", peak);
}

main();
