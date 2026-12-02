// file: examples/1.1/solutions/ex-promo.mts
export interface Promo {
  readonly discountMinor: number; // fixed discount in minor units (cents)
}

export type Discounter = (totalMinor: number) => number;

// Stale: copies the amount once, when the discounter is created (Section 1.1.6).
export function createStaleDiscounter(promo: Promo): Discounter {
  const discount = promo.discountMinor;
  return (totalMinor) => Math.max(0, totalMinor - discount);
}

// Fixed: calls `currentPromo` on every call, so it always uses the current promotion.
export function createDiscounter(currentPromo: () => Promo): Discounter {
  return (totalMinor) => Math.max(0, totalMinor - currentPromo().discountMinor);
}
