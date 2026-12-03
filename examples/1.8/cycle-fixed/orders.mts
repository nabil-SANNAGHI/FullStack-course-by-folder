// file: examples/1.8/cycle-fixed/orders.mts
import { priceLabel } from "./pricing.mts";

export { DEFAULT_CURRENCY } from "./currency.mts"; // still public here, if needed

export function describeOrder(totalCents: number): string {
  return `order total ${priceLabel(totalCents)}`;
}
