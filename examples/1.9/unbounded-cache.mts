// file: examples/1.9/unbounded-cache.mts
// A per-request cache that only grows: one entry per request, never deleted.
const responses = new Map<string, number[]>(); // a module binding: a root

for (let request = 0; ; request += 1) {
  // for (init; ; step) with no condition loops forever, like a server's traffic.
  responses.set(`req-${request}`, new Array(1_000).fill(request));
}
