// file: examples/4.2/solutions/ex-canary/latency.mts
import { readFile } from "node:fs/promises";

// How many milliseconds one readFile of `path` (a 6-byte file) takes. readFile waits
// for a thread-pool thread (Section 4.2.3), so a slow answer means the pool is busy.
export async function poolLatencyMs(path: string): Promise<number> {
  const started = performance.now();
  await readFile(path);
  return performance.now() - started;
}
