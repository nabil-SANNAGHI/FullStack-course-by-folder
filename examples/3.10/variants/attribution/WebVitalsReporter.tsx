// file: examples/3.10/variants/attribution/WebVitalsReporter.tsx
"use client";

import { useReportWebVitals } from "next/web-vitals";

type Report = Parameters<typeof useReportWebVitals>[0];

const report: Report = (metric) => {
  const { name } = metric;
  const value = Number(metric.value.toFixed(4));
  const attribution = "attribution" in metric ? metric.attribution : "no field";
  console.info(JSON.stringify({ name, value, attribution }));
};

export function WebVitalsReporter() {
  useReportWebVitals(report);
  return null;
}
