// file: examples/1.8/catalog/prices.mts
// Products and discounts. This module prints nothing.
export interface Product {
  readonly sku: string;
  readonly name: string;
  readonly priceCents: number; // integer minor units (Section 1.4.5)
}

export const products: readonly Product[] = [
  { sku: "MUG-1", name: "Mug", priceCents: 1250 },
  { sku: "HAT-2", name: "Hat", priceCents: 1999 },
];

// Not exported: private to this file. Rounds half to even (Section 1.4.8).
function roundToCents(value: number): number {
  const floor = Math.floor(value);
  const rest = value - floor;
  if (rest !== 0.5) return Math.round(value);
  return floor % 2 === 0 ? floor : floor + 1;
}

export function discounted(priceCents: number, percent: number): number {
  return roundToCents((priceCents * (100 - percent)) / 100);
}
