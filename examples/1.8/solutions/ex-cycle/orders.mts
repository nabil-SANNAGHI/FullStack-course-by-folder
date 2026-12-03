// file: examples/1.8/solutions/ex-cycle/orders.mts
import { DEFAULT_COUNTRY, ORDER_CURRENCY } from "./defaults.mts";

export { ORDER_CURRENCY }; // re-exported: existing importers keep working

const homeCountry = DEFAULT_COUNTRY; // safe now: defaults.mts always runs first

export function describeOrder(id: string, totalCents: number): string {
  return `${id}: ${totalCents} cents in ${ORDER_CURRENCY}, ships to ${homeCountry}`;
}
