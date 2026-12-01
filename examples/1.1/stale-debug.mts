// file: examples/1.1/stale-debug.mts
interface Rates {
  readonly vatBps: number;
}

let currentRates: Rates = { vatBps: 2000 };

function createQuoter(rates: Rates): (netMinor: number) => number {
  return (netMinor) => {
    // Diagnostic: the value this closure reads next to the current data.
    console.log("captured:", rates.vatBps, "current:", currentRates.vatBps);
    return netMinor + (netMinor * rates.vatBps) / 10_000;
  };
}

const quote = createQuoter(currentRates); // created once, at startup
currentRates = { vatBps: 2100 }; // configuration reload
console.log("quote:", quote(10_000));
