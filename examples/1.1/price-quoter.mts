// file: examples/1.1/price-quoter.mts
interface Rates {
  readonly vatBps: number; // VAT in basis points
  readonly shippingMinor: number; // flat shipping in minor units
}

type Quoter = (netMinor: number) => number;

let currentRates: Rates = { vatBps: 2000, shippingMinor: 500 }; // loaded at startup

function reloadRates(next: Rates): void {
  currentRates = next; // replaces the object; the old one is not changed
}

function priceWith(rates: Rates, netMinor: number): number {
  return netMinor + (netMinor * rates.vatBps) / 10_000 + rates.shippingMinor;
}

// Photograph: rates is a parameter binding that never changes after this call.
function createFixedQuoter(rates: Rates): Quoter {
  return (netMinor) => priceWith(rates, netMinor);
}

// Window: getRates runs on every quote, so it reads currentRates at call time.
function createQuoter(getRates: () => Rates): Quoter {
  return (netMinor) => priceWith(getRates(), netMinor);
}

const fixed = createFixedQuoter(currentRates);
const live = createQuoter(() => currentRates);
console.log("startup:", fixed(10_000), live(10_000));
reloadRates({ vatBps: 2100, shippingMinor: 700 });
console.log("reload: ", fixed(10_000), live(10_000));
