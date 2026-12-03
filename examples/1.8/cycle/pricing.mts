// file: examples/1.8/cycle/pricing.mts
import { DEFAULT_CURRENCY } from "./orders.mts"; // ... and pricing imports orders

const currency = DEFAULT_CURRENCY; // a top-level read: runs while pricing evaluates

export function priceLabel(cents: number): string {
  const whole = Math.trunc(cents / 100);
  return `${whole}.${String(cents % 100).padStart(2, "0")} ${currency}`;
}
