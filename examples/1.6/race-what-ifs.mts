// file: examples/1.6/race-what-ifs.mts
import { mapLimited } from "./map-limited.mts";

const skus = ["P1", "P2", "P3", "P4", "P5"];

async function peakFor(limit: number): Promise<number> {
  let inFlight = 0;
  let peak = 0;
  await mapLimited(skus, limit, async (sku) => {
    inFlight += 1;
    peak = Math.max(peak, inFlight);
    await null; // a stand-in for latency
    inFlight -= 1;
    return sku;
  });
  return peak;
}

// Two searches; each awaits its response, then writes what the screen shows.
let shown = "";
let started = 0; // how many searches have started
async function search(response: Promise<string>, keepLatestOnly: boolean): Promise<void> {
  started += 1;
  const mine = started; // this request's sequence number
  const result = await response;
  if (keepLatestOnly && mine !== started) return; // a newer search exists: drop it
  shown = result;
}

async function staleDemo(keepLatestOnly: boolean): Promise<string> {
  const slow = Promise.withResolvers<string>(); // request A: "mu"
  const fast = Promise.withResolvers<string>(); // request B: "mug", typed later
  const runs = [
    search(slow.promise, keepLatestOnly), // A starts first
    search(fast.promise, keepLatestOnly), // then B
  ];
  fast.resolve("results for mug"); // B's response arrives first ...
  slow.resolve("results for mu"); // ... A's arrives last
  await Promise.all(runs);
  return shown;
}

async function main(): Promise<void> {
  // What if the limit is 1, or larger than the number of items?
  console.log("limit 1, peak:", await peakFor(1));
  console.log("limit 20, peak:", await peakFor(20));

  // What if results were pushed as calls finish instead of stored by index?
  const gates = skus.map(() => Promise.withResolvers<void>());
  const pushed: string[] = [];
  const done = mapLimited(skus, 5, async (sku) => {
    await gates[skus.indexOf(sku)]?.promise; // wait until its gate is released below
    pushed.push(sku);
    return sku;
  });
  // toReversed: a reversed copy (Section 1.5.2), so P5's gate opens first, P1's last
  for (const gate of gates.toReversed()) gate.resolve();
  console.log("by index:", (await done).join(" "), "| pushed:", pushed.join(" "));

  // What if an older, slower response finishes last?
  console.log("unguarded shows:", await staleDemo(false));
  console.log("latest-only shows:", await staleDemo(true));
}

main();
