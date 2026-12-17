export type MetricName = "LCP" | "INP" | "CLS" | "FCP" | "TTFB";
export type Rating = "good" | "needs-improvement" | "poor";

// [good upper bound, needs-improvement upper bound]; web-vitals 6.2.3 (Section 3.10.2).
// LCP, INP, FCP and TTFB are in milliseconds; CLS has no unit.
export const THRESHOLDS: Record<MetricName, readonly [number, number]> = {
  LCP: [2500, 4000],
  INP: [200, 500],
  CLS: [0.1, 0.25],
  FCP: [1800, 3000],
  TTFB: [800, 1800],
};

// A value equal to a bound gets the better rating.
export function rateMetric(name: MetricName, value: number): Rating {
  const [good, poor] = THRESHOLDS[name];
  if (value > poor) return "poor";
  if (value > good) return "needs-improvement";
  return "good";
}

type Reported = { name: MetricName; value: number; navigationType: string };

// One line of JSON, so a log search or a probe can read it with JSON.parse.
export function formatMetric(metric: Reported): string {
  const { name, navigationType } = metric;
  const value = Number(metric.value.toFixed(4));
  return JSON.stringify({ name, value, rating: rateMetric(name, value), navigationType });
}
