// file: examples/1.9/solutions/ex-measure.mts
// Solution to "Independent: a harness" (Section 1.9.9). Exports only; the demo is in
// ex-measure-demo.mts.
export interface MeasureOptions {
  readonly warmup: number; // untimed runs first, so the JIT tiers can optimize
  readonly samples: number; // timed runs
}

export interface Measurement {
  readonly median: number; // milliseconds, with fractions
  readonly min: number;
  readonly max: number;
}

// The sink: every result is added here, so no compiler can treat the work as unused.
let sink = 0;

export function measure(run: () => number, options: MeasureOptions): Measurement {
  if (!Number.isInteger(options.samples) || options.samples < 1) {
    throw new RangeError(`samples must be a whole number above 0: ${options.samples}`);
  }
  for (let i = 0; i < options.warmup; i += 1) sink += run();
  globalThis.gc?.(); // ?.(): collect now if --expose-gc defined gc (Section 1.9.2)
  const times: number[] = [];
  for (let i = 0; i < options.samples; i += 1) {
    const start = performance.now();
    sink += run();
    times.push(performance.now() - start);
  }
  times.sort((a, b) => a - b); // numeric sort (Section 1.5.2)
  // at() returns number | undefined; samples >= 1, so ?? 0 never applies.
  const at = (index: number): number => times.at(index) ?? 0;
  return { median: at(Math.floor(times.length / 2)), min: at(0), max: at(-1) };
}

// Reading the sink keeps it observable; demos may print it.
export function sinkValue(): number {
  return sink;
}
