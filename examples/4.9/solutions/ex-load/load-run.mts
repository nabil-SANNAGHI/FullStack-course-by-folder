// file: examples/4.9/solutions/ex-load/load-run.mts
// Solution of exercise 6 (answer key: Section 4.9.16).
export interface LoadReport {
  readonly requests: number;
  readonly failed: number;
  readonly throughput: number;
  readonly p50: number;
  readonly p95: number;
  readonly p99: number;
}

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
        await res.arrayBuffer(); // done only when the body is read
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
