// file: examples/4.10/solutions/ex-growth/growth.mts
// Solution of exercise 1 (Section 4.10.3): the least-squares slope per minute.
export interface Sample {
  readonly at: number; // ms since the epoch
  readonly heapUsed: number; // bytes
}

export function growthPerMinute(samples: readonly Sample[]): number {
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
