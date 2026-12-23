// file: examples/4.9/load.mts
// A tiny load run: `total` requests at a fixed `concurrency` over keep-alive sockets.
import http from "node:http";

export interface LoadResult {
  readonly rps: number;
  readonly p50: number;
  readonly p99: number;
}

// Nearest rank on a sorted list of milliseconds: the value p% of the requests beat.
export function percentile(sorted: readonly number[], p: number): number {
  const rank = Math.max(1, Math.ceil((p / 100) * sorted.length));
  return sorted[rank - 1] as number;
}

export async function loadRun(
  port: number, path: string, total: number, concurrency: number,
): Promise<LoadResult> {
  const agent = new http.Agent({ keepAlive: true, maxSockets: concurrency });
  const times: number[] = [];
  let started = 0;
  const one = () => new Promise<void>((resolve, reject) => {
    const t0 = performance.now();
    http.get({ port, host: "127.0.0.1", path, agent }, (res) => {
      res.resume();
      res.on("end", () => { times.push(performance.now() - t0); resolve(); });
    }).on("error", reject);
  });
  const lane = async () => { while (started++ < total) await one(); };
  const begin = performance.now();
  await Promise.all(Array.from({ length: concurrency }, lane));
  const seconds = (performance.now() - begin) / 1000;
  agent.destroy();
  times.sort((a, b) => a - b);
  return { rps: total / seconds, p50: percentile(times, 50), p99: percentile(times, 99) };
}
