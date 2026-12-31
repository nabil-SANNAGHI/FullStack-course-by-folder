// file: examples/5.9/quote-cut.mts
// A cut copy of the pricer in acme-orders/src/orders/pricing.mts: the same idea (a
// subtotal, then a shipping fee below a threshold) in whole minor units, without the
// promotions, the clock or the logger. Lab A (Section 5.9.11) wraps the real pricer.
export interface Line {
  readonly sku: string;
  readonly quantity: number; // a non-negative integer
  readonly unitPriceMinor: number; // a non-negative integer, in minor units (cents)
}

export interface Quote {
  readonly subtotalMinor: number;
  readonly totalMinor: number;
}

const SHIPPING_MINOR = 500;
const FREE_SHIPPING_FROM_MINOR = 5000;

// Pure: lines in, a quote out. Nothing here knows whether the caller is in the same
// process, and both types are plain numbers and strings, which survive JSON.
export function price(lines: readonly Line[]): Quote {
  const subtotalMinor = lines.reduce((sum, l) => sum + l.quantity * l.unitPriceMinor, 0);
  const free = subtotalMinor >= FREE_SHIPPING_FROM_MINOR;
  const totalMinor = free ? subtotalMinor : subtotalMinor + SHIPPING_MINOR;
  return { subtotalMinor, totalMinor };
}
