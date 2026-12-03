// file: examples/1.8/cycle-fixed/pricing.mts
import { DEFAULT_CURRENCY } from "./currency.mts"; // no longer from orders.mts

const currency = DEFAULT_CURRENCY; // safe: currency.mts has already run

export function priceLabel(cents: number): string {
  const whole = Math.trunc(cents / 100);
  return `${whole}.${String(cents % 100).padStart(2, "0")} ${currency}`;
}
