// file: examples/4.2/exercises/ex-timeout/spin-worker.mts
// A job is { spinMs }: hold this thread busy for that long, then answer.
import { parentPort } from "node:worker_threads";

parentPort?.on("message", (job: { spinMs: number }) => {
  const end = performance.now() + job.spinMs;
  while (performance.now() < end) {
    // spin: no await, no yield
  }
  parentPort?.postMessage({ spun: job.spinMs });
});
