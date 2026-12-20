// file: examples/4.1/solutions/ex-alert/alert.mts
// In the lab this goes into acme-orders/server/src/loop-probe.mts, next to LoopReport.
export interface LoopReport {
  windowMs: number;
  utilization: number;
  samples: number;
  delayMeanMs: number;
  delayP99Ms: number;
  delayMaxMs: number;
}

export interface Limits {
  maxP99Ms: number;
  maxUtilization: number;
}

export function isDegraded(report: LoopReport, limits: Limits): boolean {
  return report.delayP99Ms > limits.maxP99Ms ||
    report.utilization > limits.maxUtilization;
}
