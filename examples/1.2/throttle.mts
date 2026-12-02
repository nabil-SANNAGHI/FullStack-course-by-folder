// file: examples/1.2/throttle.mts
// Returns a wrapper that calls fn at most once per intervalMs; calls in between
// are dropped.
export function throttle(
  fn: (value: number) => void,
  intervalMs: number,
): (value: number) => void {
  let lastRunMs = -Infinity; // smaller than every number: the first call runs
  return (value) => {
    const nowMs = Date.now(); // milliseconds since 1970 (Section 1.2.5)
    if (nowMs - lastRunMs < intervalMs) {
      return; // too soon after the last run: drop this call
    }
    lastRunMs = nowMs;
    fn(value);
  };
}
