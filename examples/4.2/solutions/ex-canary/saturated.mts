// file: examples/4.2/solutions/ex-canary/saturated.mts

// True when MORE THAN HALF of the samples (latencies in ms) are ABOVE limitMs.
// A sample equal to limitMs is not above. No samples: false.
export function isSaturated(samples: number[], limitMs: number): boolean {
  if (samples.length === 0) return false;
  const slow = samples.filter((ms) => ms > limitMs).length;
  return slow * 2 > samples.length;
}
