// file: examples/3.10/solutions/ex-rate/ex-rate.mts
import {
  rateMetric,
  type MetricName,
} from "../../../../acme-orders/web-next/src/perf/formatMetric.ts";

export type Sample = readonly [MetricName, number];

export const samples: readonly Sample[] = [
  ["LCP", 2500],
  ["LCP", 4001],
  ["CLS", 0.25],
  ["INP", 200],
  ["TTFB", 801],
];

export function classify(list: readonly Sample[]): string[] {
  return list.map(([name, value]) => `${name} ${value} ${rateMetric(name, value)}`);
}

if (import.meta.main) console.log(classify(samples).join("\n"));
