// file: acme-orders/server/bin/load.mts
// Usage: node server/bin/load.mts URL [--requests N] [--concurrency C]
// A hand-written load run (Section 4.9.9): `requests` GETs, `concurrency` at a time, one
// JSON line. It shares the CPUs with the server it measures.
import { parseArgs } from "node:util";

export interface LoadReport {
  readonly requests: number;
  readonly failed: number; // a status outside 200 to 299, or a request that threw
  readonly throughput: number; // requests per second
  readonly p50: number; // milliseconds
  readonly p95: number;
  readonly p99: number;
}

// Nearest rank on a sorted array: the value that p percent of the samples do not exceed.
export function percentile(sorted: readonly number[], p: number): number {
  if (sorted.length === 0) throw new RangeError("no samples");
  const rank = Math.max(1, Math.ceil((p / 100) * sorted.length));
  return sorted[rank - 1] as number;
}

const tenth = (ms: number): number => Math.round(ms * 10) / 10;

export async function loadRun(
  url: string,
  options: { readonly requests: number; readonly concurrency: number },
): Promise<LoadReport> {
  const times: number[] = [];
  let started = 0;
  let failed = 0;
  async function lane(): Promise<void> {
    while (started < options.requests) {
      started++;
      const begin = performance.now();
      try {
        const res = await fetch(url);
        await res.arrayBuffer(); // the response is finished when its body is read
        if (!res.ok) failed++;
      } catch {
        failed++;
      }
      times.push(performance.now() - begin);
    }
  }
  const begin = performance.now();
  await Promise.all(Array.from({ length: options.concurrency }, lane));
  const seconds = (performance.now() - begin) / 1000;
  times.sort((a, b) => a - b);
  return {
    requests: options.requests,
    failed,
    throughput: Math.round(options.requests / seconds),
    p50: tenth(percentile(times, 50)),
    p95: tenth(percentile(times, 95)),
    p99: tenth(percentile(times, 99)),
  };
}

if (import.meta.main) {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { requests: { type: "string" }, concurrency: { type: "string" } },
  });
  const requests = Number(values.requests ?? 400);
  const concurrency = Number(values.concurrency ?? 16);
  const url = positionals[0];
  if (url === undefined || !(requests >= 1) || !(concurrency >= 1)) {
    process.stderr.write("usage: load.mts URL [--requests N] [--concurrency C]\n");
    process.exit(2);
  }
  console.log(JSON.stringify(await loadRun(url, { requests, concurrency })));
}
