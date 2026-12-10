// file: examples/1.11/broken/syntax/typeof-call.mts
function load(id: string): { id: string } {
  return { id };
}

export type Loaded = typeof load("a");
