// file: examples/1.2/pipeline-order.mts
type AmountStep = (amountMinor: number) => number;

function pipe(...steps: readonly AmountStep[]): AmountStep {
  return (amountMinor) => steps.reduce((value, step) => step(value), amountMinor);
}

function amountOff(offMinor: number): (minMinor: number) => AmountStep {
  return (minMinor) => (amountMinor) =>
    amountMinor >= minMinor ? Math.max(0, amountMinor - offMinor) : amountMinor;
}

function shipping(feeMinor: number, freeFromMinor: number): AmountStep {
  return (amountMinor) =>
    amountMinor >= freeFromMinor ? amountMinor : amountMinor + feeMinor;
}

// A debugging step: logs the amount (a side effect, on purpose) and passes it on.
function tap(label: string): AmountStep {
  return (amountMinor) => {
    console.log(`  ${label}: ${amountMinor}`);
    return amountMinor;
  };
}

const save5 = amountOff(500)(5000);
const ship = shipping(499, 7500);

// Both orders agree on a typical cart, so the bug hides.
console.log("6000:", pipe(save5, ship)(6000), pipe(ship, save5)(6000));

// Bug: shipping runs before the discount, so it sees the undiscounted amount.
const wrong = pipe(tap("in"), ship, tap("shipped"), save5);
console.log("wrong order:", wrong(7800));

const right = pipe(tap("in"), save5, tap("discounted"), ship);
console.log("policy order:", right(7800));
