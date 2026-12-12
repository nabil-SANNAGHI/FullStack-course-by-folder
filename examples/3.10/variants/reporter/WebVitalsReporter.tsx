// file: examples/3.10/variants/reporter/WebVitalsReporter.tsx
"use client";

import { useReportWebVitals } from "next/web-vitals";

type Report = Parameters<typeof useReportWebVitals>[0];

// Module level: one function for the life of the page, so the reference never changes.
const report: Report = (metric) => {
  const { name, rating, navigationType } = metric;
  const value = Number(metric.value.toFixed(4));
  console.info(JSON.stringify({ name, value, rating, navigationType }));
};

export function WebVitalsReporter() {
  useReportWebVitals(report);
  return null;
}
