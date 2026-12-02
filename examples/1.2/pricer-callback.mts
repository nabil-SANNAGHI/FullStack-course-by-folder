// file: examples/1.2/pricer-callback.mts
interface Pricer {
  readonly taxBps: number; // basis points: 2000 bps = 20%
  // this: Pricer is the this parameter: it only declares the type of this
  price(this: Pricer, totalMinor: number): number;
}

const pricer: Pricer = {
  taxBps: 2000,
  price(totalMinor) {
    // Inputs chosen to divide evenly; rounding money is taught in Chapter 1.4.
    return totalMinor + (totalMinor * this.taxBps) / 10000; // minor units
  },
};

function recalculateAll(callback: (totalMinor: number) => number): number[] {
  return [6000, 12000].map((totalMinor) => callback(totalMinor)); // a plain call
}

console.log("direct:", pricer.price(6000));
try {
  console.log(recalculateAll(pricer.price)); // the method, detached
} catch (error) {
  console.log(String(error));
}
console.log("bind:", recalculateAll(pricer.price.bind(pricer)));
console.log("arrow:", recalculateAll((t) => pricer.price(t))); // Section 1.2.4
