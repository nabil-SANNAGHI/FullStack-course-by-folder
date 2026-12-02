// file: examples/1.2/quiz/q4-bind-twice.mts
function taxOf(this: { rateBps: number }, amount: number): number {
  // Inputs chosen to divide evenly; rounding money is taught in Chapter 1.4.
  return (amount * this.rateBps) / 10000; // basis points: 2000 bps is 20%
}

const vat = taxOf.bind({ rateBps: 2000 });
const reduced = vat.bind({ rateBps: 500 });

console.log(vat(1000), reduced(1000));
console.log(reduced.call({ rateBps: 0 }, 1000));
console.log(taxOf.call({ rateBps: 500 }, 1000));
