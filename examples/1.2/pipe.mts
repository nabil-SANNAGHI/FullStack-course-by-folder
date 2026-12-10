// file: examples/1.2/pipe.mts
// A step takes an amount and returns a new amount (generic version: Section 1.11.2).
type AmountStep = (amountMinor: number) => number;

// Left to right: pipe(f, g)(x) is g(f(x)).
function pipe(...steps: readonly AmountStep[]): AmountStep {
  return (amountMinor) => steps.reduce((value, step) => step(value), amountMinor);
}

// Right to left: compose(f, g)(x) is f(g(x)).
function compose(...steps: readonly AmountStep[]): AmountStep {
  // reduceRight works like reduce, but from the last element to the first
  return (amountMinor) =>
    steps.reduceRight((value, step) => step(value), amountMinor);
}

const double: AmountStep = (n) => n * 2;
const addOne: AmountStep = (n) => n + 1;

console.log("pipe:", pipe(double, addOne)(5)); // addOne(double(5))
console.log("compose:", compose(double, addOne)(5)); // double(addOne(5))
console.log("empty pipe:", pipe()(5)); // no steps: the input comes back
