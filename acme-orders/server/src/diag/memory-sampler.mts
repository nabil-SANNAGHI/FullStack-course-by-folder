// file: acme-orders/server/src/diag/memory-sampler.mts
// A memory sampler (Section 4.10.11): the last `capacity` readings of five numbers, taken
// on a timer that never keeps the process alive, and two pure verdicts over them.
import { getHeapStatistics } from "node:v8";

export interface MemorySample {
  readonly at: number; // ms since the epoch
  readonly rss: number;
  readonly heapUsed: number;
  readonly heapTotal: number;
  readonly external: number;
}

// Less than a Node.js timer, so a test can hand in a fake one.
export interface Timer {
  unref(): unknown;
  cancel(): void;
}
export type SetTimer = (tick: () => void, ms: number) => Timer;

export interface MemorySamplerOptions {
  readonly intervalMs: number;
  readonly capacity: number;
  readonly read?: () => MemorySample;
  readonly setTimer?: SetTimer;
}

export interface MemorySampler {
  samples(): readonly MemorySample[]; // oldest first
  latest(): MemorySample | undefined;
  stop(): void;
}

// rss() is the cheap call; the docs warn that memoryUsage() may be slow (Section 4.10.2).
export function readMemory(): MemorySample {
  const heap = getHeapStatistics();
  return {
    at: Date.now(),
    rss: process.memoryUsage.rss(),
    heapUsed: heap.used_heap_size,
    heapTotal: heap.total_heap_size,
    external: heap.external_memory,
  };
}

const everyMs: SetTimer = (tick, ms) => {
  const timer = setInterval(tick, ms);
  return { unref: () => timer.unref(), cancel: () => clearInterval(timer) };
};

export function createMemorySampler(options: MemorySamplerOptions): MemorySampler {
  const { intervalMs, capacity, read = readMemory, setTimer = everyMs } = options;
  const ring: MemorySample[] = [];
  const take = (): void => {
    ring.push(read());
    if (ring.length > capacity) ring.shift(); // the oldest leaves
  };
  take(); // a first sample now, so the endpoint has an answer at once
  const timer = setTimer(take, intervalMs);
  timer.unref(); // a sampler must not keep the process alive
  return {
    samples: () => [...ring],
    latest: () => ring.at(-1),
    stop: () => timer.cancel(),
  };
}

// Bytes of heapUsed gained per minute: the least-squares slope over all samples.
export function growth(samples: readonly MemorySample[]): number {
  const n = samples.length;
  if (n < 2) return 0;
  const meanT = samples.reduce((sum, s) => sum + s.at, 0) / n;
  const meanY = samples.reduce((sum, s) => sum + s.heapUsed, 0) / n;
  let covariance = 0;
  let variance = 0;
  for (const s of samples) {
    covariance += (s.at - meanT) * (s.heapUsed - meanY);
    variance += (s.at - meanT) ** 2;
  }
  return variance === 0 ? 0 : Math.round((covariance / variance) * 60_000);
}

// True when the lowest value of every window is above the one before: a floor that
// rises, whatever the sawtooth does between collections (Section 4.10.3). The window
// floors are those of one field of the samples.
function rising(
  samples: readonly MemorySample[],
  windows: number,
  field: "heapUsed" | "external",
): boolean {
  const size = Math.floor(samples.length / windows);
  if (windows < 2 || size < 2) return false;
  const used = samples.slice(samples.length - windows * size).map((s) => s[field]);
  const floors: number[] = [];
  for (let w = 0; w < windows; w++) {
    floors.push(Math.min(...used.slice(w * size, (w + 1) * size)));
  }
  return floors.every((floor, i) => i === 0 || floor > (floors[i - 1] ?? Infinity));
}

// The JavaScript heap's floor (Section 4.10.3).
export const floorRising = (samples: readonly MemorySample[], windows: number): boolean =>
  rising(samples, windows, "heapUsed");

// The same verdict for `external`, where a Buffer's bytes are counted: a leak of
// Buffers leaves the heap floor flat (Section 4.10.13).
export const externalRising = (
  samples: readonly MemorySample[],
  windows: number,
): boolean => rising(samples, windows, "external");
