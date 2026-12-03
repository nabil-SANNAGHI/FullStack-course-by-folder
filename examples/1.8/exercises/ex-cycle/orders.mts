// file: examples/1.8/exercises/ex-cycle/orders.mts
import { DEFAULT_COUNTRY } from "./customers.mts";

export const ORDER_CURRENCY = "EUR";

const homeCountry = DEFAULT_COUNTRY; // a top-level read: runs while orders evaluates

export function describeOrder(id: string, totalCents: number): string {
  return `${id}: ${totalCents} cents in ${ORDER_CURRENCY}, ships to ${homeCountry}`;
}
