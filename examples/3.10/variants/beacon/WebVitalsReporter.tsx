// file: examples/3.10/variants/beacon/WebVitalsReporter.tsx
"use client";

import { useReportWebVitals } from "next/web-vitals";

type Report = Parameters<typeof useReportWebVitals>[0];

const report: Report = (metric) => {
  const { name, value, rating, id } = metric;
  const body = JSON.stringify({ name, value, rating, id, path: location.pathname });
  navigator.sendBeacon("/api/vitals", body);
};

export function WebVitalsReporter() {
  useReportWebVitals(report);
  return null;
}
