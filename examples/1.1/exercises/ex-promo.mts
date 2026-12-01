// Starter for the exercise "Independent: promotions" (Section 1.1.10). Copy this file
// to examples/1.1/solutions/ex-promo.mts and fix it there.
export interface Promo {
  readonly discountMinor: number; // fixed discount in minor units (cents)
}

export type Discounter = (totalMinor: number) => number;

// Bug: copies the amount once, when the discounter is created.
export function createDiscounter(promo: Promo): Discounter {
  const discount = promo.discountMinor;
  return (totalMinor) => Math.max(0, totalMinor - discount);
}

let promo: Promo = { discountMinor: 500 };
const discounter = createDiscounter(promo);
console.log("before:", discounter(10000));
promo = { discountMinor: 1500 }; // the promotion changes
console.log("after:", discounter(10000), "current discount:", promo.discountMinor);
