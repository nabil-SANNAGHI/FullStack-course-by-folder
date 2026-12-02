// file: examples/1.4/falsy-zero.mts
interface Promo {
  readonly code: string;
  readonly discountCents?: number; // integer cents (minor units, Section 1.4.5)
}

const DEFAULT_DISCOUNT = 500;

function discountBroken(promo: Promo): number {
  if (!promo.discountCents) return DEFAULT_DISCOUNT; // meant: "not given"
  return promo.discountCents;
}

function discountFixed(promo: Promo): number {
  return promo.discountCents ?? DEFAULT_DISCOUNT; // only null or undefined
}

const promos: Promo[] = [
  { code: "WELCOME" },
  { code: "STAFF-NONE", discountCents: 0 },
  { code: "SPRING", discountCents: 250 },
];
for (const promo of promos) {
  console.log(promo.code, discountBroken(promo), discountFixed(promo));
}
