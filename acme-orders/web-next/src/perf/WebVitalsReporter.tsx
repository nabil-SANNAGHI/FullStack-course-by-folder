"use client";

import { useReportWebVitals } from "next/web-vitals";
import { formatMetric } from "./formatMetric";

type Report = Parameters<typeof useReportWebVitals>[0];

// Module level: one function for the life of the page, so the reference never changes.
const report: Report = (metric) => {
  console.info(formatMetric(metric));
};

export function WebVitalsReporter() {
  useReportWebVitals(report);
  return null;
}
