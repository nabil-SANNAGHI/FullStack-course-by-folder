// file: examples/1.6/solutions/ex-latest-search-demo.mts
// The starter's run: "mug" answers first, the older "mu" answers last
import { createSearchBox } from "./ex-latest-search.mts";

async function main(): Promise<void> {
  const mu = Promise.withResolvers<string>();
  const mug = Promise.withResolvers<string>();
  const pending = new Map<string, Promise<string>>([
    ["mu", mu.promise],
    ["mug", mug.promise],
  ]);
  const box = createSearchBox((query) => pending.get(query) ?? Promise.resolve(""));

  const first = box.type("mu"); // the reader types "mu", then "mug"
  const second = box.type("mug");
  mug.resolve("results for mug"); // the newer request answers first
  await second;
  console.log("after mug answered:", box.shown());
  mu.resolve("results for mu"); // the older, slower request answers last
  await first;
  console.log("after mu answered:", box.shown());
}

main();
