// Starter for the exercise "Challenge: latest search wins" (Section 1.6.10). Copy this
// file to examples/1.6/solutions/ex-latest-search.mts and extend it there.

type Search = (query: string) => Promise<string>; // asks the server, returns results

interface SearchBox {
  readonly type: (query: string) => Promise<void>; // the reader typed query
  readonly shown: () => string; // the results on screen now
}

function createSearchBox(search: Search): SearchBox {
  let shown = "nothing yet"; // kept in the closure (Section 1.1.5)

  // Bug: every response is applied when it arrives, so a slow, older request
  // overwrites the results of a newer one (Section 1.6.7).
  async function type(query: string): Promise<void> {
    const results = await search(query);
    shown = results;
  }

  return { type, shown: () => shown };
}

async function main(): Promise<void> {
  // One deferred promise per request, so the script decides the order responses
  // arrive in (Promise.withResolvers, Section 1.6.5).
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
