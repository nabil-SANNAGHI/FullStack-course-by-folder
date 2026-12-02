// file: examples/1.2/quiz/q7-pipe-order.mts
type AmountStep = (amountMinor: number) => number;

function pipe(...steps: readonly AmountStep[]): AmountStep {
  return (amountMinor) => steps.reduce((value, step) => step(value), amountMinor);
}

function compose(...steps: readonly AmountStep[]): AmountStep {
  return (amountMinor) =>
    steps.reduceRight((value, step) => step(value), amountMinor);
}

// Inputs chosen to divide evenly; rounding money is taught in Chapter 1.4.
const tenPercentOff: AmountStep = (n) => n - n / 10;
const addShipping: AmountStep = (n) => n + 500;

console.log(pipe(tenPercentOff, addShipping)(6000));
console.log(compose(tenPercentOff, addShipping)(6000));
console.log(pipe(addShipping, tenPercentOff)(6000));
