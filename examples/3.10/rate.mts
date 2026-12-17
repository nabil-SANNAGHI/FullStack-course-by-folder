// file: examples/3.10/rate.mts
// Section 3.10.2: rate a metric value with the web-vitals@6.2.3 thresholds.
export type MetricName = "LCP" | "INP" | "CLS" | "FCP" | "TTFB";
export type Rating = "good" | "needs-improvement" | "poor";

// [good upper bound, needs-improvement upper bound]; LCP, INP, FCP, TTFB in ms.
export const thresholds: Record<MetricName, readonly [number, number]> = {
  LCP: [2500, 4000],
  INP: [200, 500],
  CLS: [0.1, 0.25],
  FCP: [1800, 3000],
  TTFB: [800, 1800],
};

export function rate(name: MetricName, value: number): Rating {
  const [good, poor] = thresholds[name];
  if (value > poor) return "poor";
  if (value > good) return "needs-improvement";
  return "good";
}

if (import.meta.main) {
  const samples: [MetricName, number][] = [
    ["LCP", 476], ["LCP", 2500], ["LCP", 2600], ["LCP", 4001],
    ["INP", 312], ["CLS", 0.0021], ["CLS", 0.25], ["TTFB", 800],
  ];
  for (const [name, value] of samples) {
    console.log(`${name} ${value} -> ${rate(name, value)}`);
  }
}
