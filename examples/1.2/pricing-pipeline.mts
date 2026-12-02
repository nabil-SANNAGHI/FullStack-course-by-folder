// file: examples/1.2/pricing-pipeline.mts
// Amounts are integer minor units (cents), Section 1.2.2.
type AmountStep = (amountMinor: number) => number;

function pipe(...steps: readonly AmountStep[]): AmountStep {
  return (amountMinor) => steps.reduce((value, step) => step(value), amountMinor);
}

// Curried: amountOff(offMinor)(minMinor)(amountMinor), one argument per call.
function amountOff(offMinor: number): (minMinor: number) => AmountStep {
  return (minMinor) => (amountMinor) =>
    amountMinor >= minMinor ? Math.max(0, amountMinor - offMinor) : amountMinor;
}

// Adds the fee unless the amount reaches the free-shipping threshold.
function shipping(feeMinor: number, freeFromMinor: number): AmountStep {
  return (amountMinor) =>
    amountMinor >= freeFromMinor ? amountMinor : amountMinor + feeMinor;
}

console.log("one call per argument:", amountOff(500)(5000)(6000));

const save5 = amountOff(500)(5000); // 500 off orders of at least 5000
const checkout = pipe(save5, shipping(499, 7500)); // discounts first, then shipping

console.log("subtotal 6000:", checkout(6000));
console.log("subtotal 9000:", checkout(9000));

// What if: a new rule is one more argument, in the place the policy says.
const save10 = amountOff(1000)(10000);
const withSave10 = pipe(save10, save5, shipping(499, 7500));
console.log("subtotal 12000:", checkout(12000), withSave10(12000));
