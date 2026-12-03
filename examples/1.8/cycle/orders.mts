// file: examples/1.8/cycle/orders.mts
import { priceLabel } from "./pricing.mts"; // orders imports pricing ...

export const DEFAULT_CURRENCY = "EUR";

export function describeOrder(totalCents: number): string {
  return `order total ${priceLabel(totalCents)}`; // read inside a function: later
}
