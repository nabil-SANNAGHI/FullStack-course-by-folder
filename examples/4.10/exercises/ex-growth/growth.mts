// file: examples/4.10/exercises/ex-growth/growth.mts
// Exercise 1 (Section 4.10.3): bytes of `heapUsed` gained per minute.
// growthPerMinute(samples) is the least-squares slope of heapUsed against `at` (ms),
// times 60,000, rounded to a whole number; 0 for fewer than 2 samples or when every
// `at` is equal. Today it returns 0 always. Fix it.
export interface Sample {
  readonly at: number; // ms since the epoch
  readonly heapUsed: number; // bytes
}

export function growthPerMinute(samples: readonly Sample[]): number {
  void samples;
  return 0;
}
