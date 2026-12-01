// file: acme-orders/src/lib/pipe.mts
// Function composition for amounts (Section 1.2.6). Typed on numbers; a version for
// any type needs generics (Chapter 1.11).

// A step takes an amount in integer minor units and returns a new amount.
export type AmountStep = (amountMinor: number) => number;

// Left to right: pipe(f, g)(x) is g(f(x)). pipe() returns its input unchanged.
export function pipe(...steps: readonly AmountStep[]): AmountStep {
  return (amountMinor) => steps.reduce((value, step) => step(value), amountMinor);
}
