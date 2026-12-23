// file: examples/4.9/exercises/ex-load/load-run.mts
// Exercise 6 (Section 4.9.9): a small load generator.
//  - percentile(sorted, p): nearest rank on an ascending array: the value at position
//    ceil(p / 100 * length) (counting from 1, at least 1); an empty array throws
//    RangeError.
//  - loadRun(url, { requests, concurrency }): sends `requests` GETs, never more than
//    `concurrency` at once; a response is done when its body has been read. A status
//    outside 200 to 299, or a request that throws, counts in `failed` and the run goes
//    on. Times are milliseconds with one decimal; throughput is requests per second,
//    rounded to a whole number.
// Today it sends nothing and reports zeros. Fix it; check-load.sh runs a two-worker
// cluster and calls your code.
export interface LoadReport {
  readonly requests: number;
  readonly failed: number;
  readonly throughput: number;
  readonly p50: number;
  readonly p95: number;
  readonly p99: number;
}

export function percentile(sorted: readonly number[], p: number): number {
  void sorted;
  void p;
  return 0;
}

export async function loadRun(
  url: string,
  options: { readonly requests: number; readonly concurrency: number },
): Promise<LoadReport> {
  void url;
  const { requests } = options;
  return { requests, failed: 0, throughput: 0, p50: 0, p95: 0, p99: 0 };
}
