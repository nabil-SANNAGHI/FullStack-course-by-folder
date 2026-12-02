// file: examples/1.6/clinic-never-settles.mts
// A callback API: it answers later with the rate, or with undefined for an unknown
// currency (a real one might be a pricing SDK, a vendor's client library; here a timer
// stands in for the network).
function lookupRate(currency: string, done: (rate: number | undefined) => void): void {
  const rates = new Map([["USD", 1]]);
  setTimeout(() => done(rates.get(currency)), 10);
}

// broken: resolve on one branch only; an unknown currency leaves the promise pending
function rateOf(currency: string): Promise<number> {
  return new Promise<number>((resolve) => {
    lookupRate(currency, (rate) => {
      if (rate !== undefined) resolve(rate);
    });
  });
}

async function main(): Promise<void> {
  for (const currency of ["USD", "EUR"]) {
    console.log(currency, await rateOf(currency));
  }
  console.log("done");
}

main();
