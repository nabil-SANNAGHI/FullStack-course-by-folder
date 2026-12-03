// file: examples/1.9/measure.mts
// measure(): a small microbenchmark harness. It prints nothing; callers print.
export interface MeasureOptions {
  readonly warmup: number; // untimed runs first, so the JIT tiers can optimize
  readonly samples: number; // timed runs; the median of them is returned
}

// The sink: every result is added here, so no compiler can treat the work as unused.
let sink = 0;

export function measure(run: () => number, options: MeasureOptions): number {
  for (let i = 0; i < options.warmup; i += 1) sink += run();
  globalThis.gc?.(); // ?.(): collect now if --expose-gc defined gc (Section 1.9.2)
  const times: number[] = [];
  for (let i = 0; i < options.samples; i += 1) {
    const start = performance.now(); // milliseconds, with fractions
    sink += run();
    times.push(performance.now() - start);
  }
  times.sort((a, b) => a - b); // numeric sort (Section 1.5.2)
  return times[Math.floor(times.length / 2)] ?? 0; // the median sample
}

// Reading the sink keeps it observable; benchmarks may print it.
export function sinkValue(): number {
  return sink;
}
