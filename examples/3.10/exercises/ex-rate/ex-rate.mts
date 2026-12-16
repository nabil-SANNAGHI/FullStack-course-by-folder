// file: examples/3.10/exercises/ex-rate/ex-rate.mts
// Starter for the exercise "Guided: classify five numbers" (Section 3.10.13).
// Use `rateMetric` from the shipped web-next code (Section 3.10.2) and return one line
// per sample, like "LCP 2500 good".
import type { MetricName } from "../../../../acme-orders/web-next/src/perf/formatMetric.ts";

export type Sample = readonly [MetricName, number];

export const samples: readonly Sample[] = [
  ["LCP", 2500],
  ["LCP", 4001],
  ["CLS", 0.25],
  ["INP", 200],
  ["TTFB", 801],
];

export function classify(list: readonly Sample[]): string[] {
  void list;
  return [];
}

if (import.meta.main) console.log(classify(samples).join("\n"));
