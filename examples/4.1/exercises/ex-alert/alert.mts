// file: examples/4.1/exercises/ex-alert/alert.mts
// In the lab you would add isDegraded to acme-orders/server/src/loop-probe.mts,
// next to LoopReport. Examples cannot import the lab, so the type is copied here.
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

// TODO: true when delayP99Ms is above limits.maxP99Ms, or utilization is above
// limits.maxUtilization. Equal to a limit is not above it.
export function isDegraded(report: LoopReport, limits: Limits): boolean {
  void report;
  void limits;
  throw new Error("TODO");
}
