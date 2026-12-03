// file: examples/1.8/solutions/ex-cycle/tax.mts
import { ORDER_CURRENCY } from "./defaults.mts";

const ratesBps = new Map([
  ["DE", 1900],
  ["FR", 2000],
]);

export function taxRateBps(country: string): number {
  return ratesBps.get(country) ?? 0;
}

export function taxLabel(country: string): string {
  return `VAT ${taxRateBps(country) / 100}% on ${ORDER_CURRENCY}`; // read when called
}
