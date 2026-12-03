// file: examples/1.6/solutions/ex-latest-search.mts
// Solution to "Challenge: latest search wins" (Section 1.6.10), from the starter
// examples/1.6/exercises/ex-latest-search.mts.

export type Search = (query: string) => Promise<string>; // asks the server

export interface SearchBox {
  readonly type: (query: string) => Promise<void>; // the reader typed query
  readonly shown: () => string; // the results on screen now
}

export function createSearchBox(search: Search): SearchBox {
  let shown = "nothing yet"; // kept in the closure (Section 1.1.5)
  let latest = 0; // number of the newest request, also in the closure

  async function type(query: string): Promise<void> {
    latest += 1;
    const mine = latest; // taken before the await: this request's number
    const results = await search(query);
    if (mine === latest) shown = results; // an older response is dropped
  }

  return { type, shown: () => shown };
}
