// file: acme-orders/server/src/loop-probe.mts
import { monitorEventLoopDelay, performance } from "node:perf_hooks";

export interface LoopReport {
  windowMs: number;
  utilization: number;
  samples: number;
  delayMeanMs: number;
  delayP99Ms: number;
  delayMaxMs: number;
}

export interface LoopProbe {
  report(): LoopReport;
  stop(): void;
}

const NS_PER_MS = 1e6;
const round = (value: number): number => Math.round(value * 100) / 100;

export function startLoopProbe(resolutionMs = 10): LoopProbe {
  const histogram = monitorEventLoopDelay({ resolution: resolutionMs });
  histogram.enable();
  let lastElu = performance.eventLoopUtilization();
  let windowStart = performance.now();

  // The histogram records the time between ticks, so an idle loop reads about
  // the resolution (Section 4.1.8): subtract it, and never report below 0.
  const delayMs = (ns: number): number =>
    round(Math.max(0, ns / NS_PER_MS - resolutionMs));

  return {
    report(): LoopReport {
      const now = performance.now();
      const elu = performance.eventLoopUtilization();
      const samples = histogram.count;
      const result: LoopReport = {
        windowMs: round(now - windowStart),
        utilization: round(performance.eventLoopUtilization(elu, lastElu).utilization),
        samples,
        delayMeanMs: samples === 0 ? 0 : delayMs(histogram.mean),
        delayP99Ms: samples === 0 ? 0 : delayMs(histogram.percentile(99)),
        delayMaxMs: samples === 0 ? 0 : delayMs(histogram.max),
      };
      histogram.reset(); // a new window starts here (see the reset trap, 4.1.8)
      lastElu = elu;
      windowStart = now;
      return result;
    },
    stop(): void {
      histogram.disable();
    },
  };
}
