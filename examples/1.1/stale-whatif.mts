// file: examples/1.1/stale-whatif.mts
interface MutableRates {
  vatBps: number; // not readonly: this example mutates it on purpose
}

const rates: MutableRates = { vatBps: 2000 };
const vatOf = (netMinor: number): number => (netMinor * rates.vatBps) / 10_000;
rates.vatBps = 2100; // mutate the captured object instead of replacing it
console.log("mutated object:", vatOf(10_000));

// The rate as an argument: nothing is captured, so nothing can go stale.
const vatAt = (netMinor: number, vatBps: number): number => (netMinor * vatBps) / 10_000;
console.log("rate per call:", vatAt(10_000, 2000), vatAt(10_000, 2100));
